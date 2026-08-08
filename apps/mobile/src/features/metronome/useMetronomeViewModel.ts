import { type MetronomeConfig } from "@hanmadi/audio-contracts";
import { calculateBeatPositions, createTimeSignature } from "@hanmadi/domain";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useStore } from "zustand";

import { useAppContainer } from "../../app/AppContainerProvider";
import {
  AUDIO_UNAVAILABLE_MESSAGE,
  engineNotice,
  toUserAudioMessage,
} from "../audioMessages";
import type { PlaybackViewStatus } from "../../application/playback/createPlaybackStore";
import type { SettingsStore } from "../../application/settings/SettingsStore";
import { DEFAULT_BPM_SETTING_KEY } from "../../application/settings/settingKeys";
import type { MetronomeViewModel } from "./viewModel";

/** PRD Defaults. */
const DEFAULT_BPM = 80;

/** Mirrors `assertValidBpm` in @hanmadi/audio-contracts. */
const MIN_BPM = 30;
const MAX_BPM = 300;

function readStoredBpm(value: unknown): number {
  return typeof value === "number" &&
    Number.isInteger(value) &&
    value >= MIN_BPM &&
    value <= MAX_BPM
    ? value
    : DEFAULT_BPM;
}

function readStoredBpmFrom(settings: SettingsStore): number {
  try {
    return readStoredBpm(settings.get(DEFAULT_BPM_SETTING_KEY));
  } catch {
    return DEFAULT_BPM;
  }
}

function toViewStatus(
  status: PlaybackViewStatus,
): MetronomeViewModel["status"] {
  switch (status) {
    case "preparing":
      return "preparing";
    case "playing":
      return "playing";
    case "paused":
      return "paused";
    case "suspended":
      return "suspended";
    case "error":
      return "error";
    default:
      return "idle";
  }
}

export function useMetronomeViewModel(): MetronomeViewModel {
  const { audio, settings, playbackStore, soundLibrary } = useAppContainer();

  const status = useStore(playbackStore, (state) => state.status);
  const error = useStore(playbackStore, (state) => state.error);

  const [bpm, setBpm] = useState(() => readStoredBpmFrom(settings));
  const [currentBeatIndex, setCurrentBeatIndex] = useState<number | null>(null);

  const timeSignature = useMemo(() => createTimeSignature(4, 4), []);
  const beatPositions = useMemo(
    () => calculateBeatPositions(timeSignature),
    [timeSignature],
  );
  const accentIndices = useMemo(
    () =>
      beatPositions
        .filter(({ isPrimaryAccent }) => isPrimaryAccent)
        .map(({ beatIndex }) => beatIndex),
    [beatPositions],
  );

  const metronome = audio.status === "ready" ? audio.adapters.metronome : null;

  const buildConfig = useCallback(
    (nextBpm: number): MetronomeConfig => ({
      bpm: nextBpm,
      numerator: timeSignature.numerator,
      denominator: timeSignature.denominator,
      subdivision: 1,
      accents: beatPositions.map(({ isPrimaryAccent }) =>
        isPrimaryAccent ? 1 : 0,
      ),
      countMode: "click",
      soundId: soundLibrary.selectedId(),
    }),
    [beatPositions, soundLibrary, timeSignature],
  );

  const fail = useCallback(
    (cause: unknown) => {
      playbackStore
        .getState()
        .fail(
          "invalid-state",
          toUserAudioMessage(cause, "메트로놈을 시작하지 못했습니다."),
        );
    },
    [playbackStore],
  );

  const prepare = useCallback(() => {
    if (audio.status === "unavailable") {
      playbackStore
        .getState()
        .fail("native-unavailable", AUDIO_UNAVAILABLE_MESSAGE);
      return;
    }
    if (!metronome) return;

    playbackStore.getState().beginPreparing();
    metronome
      .prepare()
      .then(() => playbackStore.getState().markReady())
      .catch((cause: unknown) => {
        playbackStore
          .getState()
          .fail(
            "initialization-failed",
            toUserAudioMessage(cause, "오디오를 준비하지 못했습니다."),
          );
      });
  }, [audio, metronome, playbackStore]);

  // Prepare once per mounted screen, and leave the engine stopped on the way out.
  useEffect(() => {
    prepare();
    return () => {
      if (!metronome) return;
      try {
        metronome.stop();
      } catch {
        // Stopping an engine that never started is not an error worth surfacing.
      }
      playbackStore.getState().reset();
    };
  }, [prepare, metronome, playbackStore]);

  // Beat telemetry stays local to this screen and is always unsubscribed.
  // docs/architecture/STATE_MODEL.md: "never global, never schedules audio".
  useEffect(() => {
    if (!metronome) return;

    const subscription = metronome.addBeatListener((event) => {
      setCurrentBeatIndex(event.beatIndex);
    });
    return () => {
      subscription.remove();
      setCurrentBeatIndex(null);
    };
  }, [metronome]);

  const applyBpm = useCallback(
    (nextBpm: number) => {
      const clamped = Math.min(MAX_BPM, Math.max(MIN_BPM, nextBpm));
      if (clamped === bpm) return;

      setBpm(clamped);
      settings.set(DEFAULT_BPM_SETTING_KEY, clamped);

      // Tempo changes must not restart the scheduler; that is what would
      // accumulate phase error across changes (ADR-002).
      if (!metronome || playbackStore.getState().status !== "playing") return;
      try {
        metronome.updateBpm(clamped);
      } catch (cause) {
        fail(cause);
      }
    },
    [bpm, fail, metronome, playbackStore, settings],
  );

  const decrementBpm = useCallback(() => applyBpm(bpm - 1), [applyBpm, bpm]);
  const incrementBpm = useCallback(() => applyBpm(bpm + 1), [applyBpm, bpm]);

  const togglePlayback = useCallback(() => {
    if (audio.status === "unavailable") {
      playbackStore
        .getState()
        .fail("native-unavailable", AUDIO_UNAVAILABLE_MESSAGE);
      return;
    }
    if (!metronome) return;

    const playback = playbackStore.getState();
    try {
      if (playback.status === "playing") {
        metronome.pause();
        playbackStore.getState().markPaused();
        return;
      }
      if (playback.status === "paused" || playback.status === "suspended") {
        metronome.resume();
        playbackStore.getState().markPlaying();
        return;
      }
      metronome.start(buildConfig(bpm));
      playbackStore.getState().markPlaying();
    } catch (cause) {
      fail(cause);
    }
  }, [audio, bpm, buildConfig, fail, metronome, playbackStore]);

  const retry = useCallback(() => {
    setCurrentBeatIndex(null);
    prepare();
  }, [prepare]);

  const message = useMemo(() => {
    if (error) return error.message;
    if (audio.status !== "ready") return null;
    return engineNotice(audio.adapters.engine);
  }, [audio, error]);

  return {
    bpm,
    meterLabel: `${timeSignature.numerator}/${timeSignature.denominator}`,
    beatCount: timeSignature.numerator,
    accentIndices,
    status: toViewStatus(status),
    currentBeatIndex,
    message,
    decrementBpm,
    incrementBpm,
    togglePlayback,
    retry,
  };
}
