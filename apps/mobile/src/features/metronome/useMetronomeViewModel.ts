import { type MetronomeConfig } from "@hanmadi/audio-contracts";
import { calculateBeatPositions, createTimeSignature } from "@hanmadi/domain";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useStore } from "zustand";

import { useAppContainer } from "../../app/AppContainerProvider";
import {
  AUDIO_UNAVAILABLE_MESSAGE,
  engineNotice,
  toUserAudioMessage,
} from "../audioMessages";
import type { PlaybackViewStatus } from "../../application/playback/createPlaybackStore";
import type { SettingsStore } from "../../application/settings/SettingsStore";
import {
  DEFAULT_BPM_SETTING_KEY,
  METRONOME_METER_SETTING_KEY,
  METRONOME_SUBDIVISION_SETTING_KEY,
} from "../../application/settings/settingKeys";
import { collectTaps, estimateTempo } from "./tapTempo";
import {
  METER_OPTIONS,
  SUBDIVISION_OPTIONS,
  type MeterOption,
  type MetronomeViewModel,
  type SubdivisionOption,
} from "./viewModel";

/** PRD Defaults. */
const DEFAULT_BPM = 80;
const DEFAULT_METER: MeterOption = "4/4";
const DEFAULT_SUBDIVISION: SubdivisionOption = "1";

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

function readStoredChoice<Value extends string>(
  settings: SettingsStore,
  key: string,
  options: readonly Value[],
  fallback: Value,
): Value {
  try {
    const stored = settings.get(key);
    return options.find((option) => option === stored) ?? fallback;
  } catch {
    return fallback;
  }
}

function parseMeter(meter: MeterOption): {
  numerator: number;
  denominator: number;
} {
  const [numerator, denominator] = meter.split("/").map(Number);
  return { numerator: numerator ?? 4, denominator: denominator ?? 4 };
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
  const [meterLabel, setMeterLabel] = useState<MeterOption>(() =>
    readStoredChoice(
      settings,
      METRONOME_METER_SETTING_KEY,
      METER_OPTIONS,
      DEFAULT_METER,
    ),
  );
  const [subdivision, setSubdivision] = useState<SubdivisionOption>(() =>
    readStoredChoice(
      settings,
      METRONOME_SUBDIVISION_SETTING_KEY,
      SUBDIVISION_OPTIONS,
      DEFAULT_SUBDIVISION,
    ),
  );
  const [soundName, setSoundName] = useState("기본 클릭");
  const [currentBeatIndex, setCurrentBeatIndex] = useState<number | null>(null);
  const taps = useRef<readonly number[]>([]);

  const { numerator, denominator } = parseMeter(meterLabel);
  const timeSignature = useMemo(
    () => createTimeSignature(numerator, denominator),
    [denominator, numerator],
  );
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
  const steps = Number(subdivision);

  const buildConfig = useCallback(
    (nextBpm: number): MetronomeConfig => ({
      bpm: nextBpm,
      numerator: timeSignature.numerator,
      denominator: timeSignature.denominator,
      subdivision: steps,
      // The contract requires one accent slot per subdivision, not per beat.
      accents: beatPositions.flatMap(({ isPrimaryAccent }) =>
        Array.from({ length: steps }, (_, step) =>
          step === 0 && isPrimaryAccent ? 1 : 0,
        ),
      ),
      countMode: "click",
      soundId: soundLibrary.selectedId(),
    }),
    [beatPositions, soundLibrary, steps, timeSignature],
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

  // The sound is chosen on another screen, so its name is re-read whenever this
  // screen becomes active again.
  useEffect(() => {
    let cancelled = false;
    void soundLibrary.list().then((sounds) => {
      if (cancelled) return;
      const selected = sounds.find(
        (sound) => sound.id === soundLibrary.selectedId(),
      );
      setSoundName(selected?.name ?? "기본 클릭");
    });
    return () => {
      cancelled = true;
    };
  }, [soundLibrary, status]);

  const applyBpm = useCallback(
    (nextBpm: number) => {
      const clamped = Math.min(MAX_BPM, Math.max(MIN_BPM, Math.round(nextBpm)));
      if (clamped === bpm) return;

      setBpm(clamped);
      settings.set(DEFAULT_BPM_SETTING_KEY, clamped);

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
  const nudgeBpm = useCallback(
    (delta: number) => applyBpm(bpm + delta),
    [applyBpm, bpm],
  );

  const tapTempo = useCallback(() => {
    taps.current = collectTaps(taps.current, Date.now());
    const estimated = estimateTempo(taps.current);
    if (estimated !== null) applyBpm(estimated);
  }, [applyBpm]);

  const selectMeter = useCallback(
    (meter: MeterOption) => {
      if (meter === meterLabel) return;
      setMeterLabel(meter);
      settings.set(METRONOME_METER_SETTING_KEY, meter);
      setCurrentBeatIndex(null);
    },
    [meterLabel, settings],
  );

  const selectSubdivision = useCallback(
    (next: SubdivisionOption) => {
      if (next === subdivision) return;
      setSubdivision(next);
      settings.set(METRONOME_SUBDIVISION_SETTING_KEY, next);
    },
    [settings, subdivision],
  );

  // A meter or subdivision change rebuilds the measure without stopping it.
  const isPlaying = status === "playing";
  useEffect(() => {
    if (!metronome || !isPlaying) return;
    try {
      metronome.updatePattern(buildConfig(bpm));
    } catch (cause) {
      fail(cause);
    }
    // `bpm` is deliberately excluded: tempo has its own coalesced path.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [meterLabel, subdivision, isPlaying, metronome]);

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
    meterLabel,
    beatCount: timeSignature.numerator,
    accentIndices,
    subdivision,
    soundName,
    status: toViewStatus(status),
    currentBeatIndex,
    message,
    decrementBpm,
    incrementBpm,
    nudgeBpm,
    selectMeter,
    selectSubdivision,
    tapTempo,
    togglePlayback,
    retry,
  };
}
