import type { MetronomeConfig } from "@hanmadi/audio-contracts";
import {
  calculateBeatPositions,
  calculateChantSyllables,
  type MeasureCard,
} from "@hanmadi/domain";
import { useCallback, useEffect, useMemo, useState } from "react";
import { useStore } from "zustand";

import { useAppContainer } from "../../app/AppContainerProvider";
import {
  AUDIO_UNAVAILABLE_MESSAGE,
  engineNotice,
  toUserAudioMessage,
} from "../audioMessages";
import type { PlaybackViewStatus } from "../../application/playback/createPlaybackStore";
import type { MeasureCardRepository } from "../../application/repositories/MeasureCardRepository";
import type { PracticePlayerViewModel } from "./viewModel";

type CardLoadResult =
  | { readonly card: MeasureCard; readonly error: null }
  | { readonly card: null; readonly error: string };

async function readCard(
  cards: MeasureCardRepository,
  cardId: string,
): Promise<CardLoadResult> {
  try {
    const stored = await cards.getById(cardId);
    return stored
      ? { card: stored, error: null }
      : { card: null, error: "저장된 마디를 찾을 수 없습니다." };
  } catch (cause) {
    return {
      card: null,
      error:
        cause instanceof Error
          ? cause.message
          : "저장된 마디를 불러오지 못했습니다.",
    };
  }
}

export type UsePracticePlayerViewModelOptions = {
  readonly cardId: string;
};

export function usePracticePlayerViewModel(
  options: UsePracticePlayerViewModelOptions,
): PracticePlayerViewModel {
  const { audio, cards, chantVoices, playbackStore, soundLibrary } =
    useAppContainer();
  const playbackStatus = useStore(playbackStore, (state) => state.status);
  const playbackError = useStore(playbackStore, (state) => state.error);
  const [card, setCard] = useState<MeasureCard | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [currentBeatIndex, setCurrentBeatIndex] = useState<number | null>(null);
  const metronome = audio.status === "ready" ? audio.adapters.metronome : null;

  const load = useCallback(async () => {
    const result = await readCard(cards, options.cardId);
    setCard(result.card);
    setLoadError(result.error);
  }, [cards, options.cardId]);

  useEffect(() => {
    let active = true;
    void readCard(cards, options.cardId).then((result) => {
      if (!active) return;
      setCard(result.card);
      setLoadError(result.error);
    });
    return () => {
      active = false;
    };
  }, [cards, options.cardId]);

  const beatPositions = useMemo(
    () => (card ? calculateBeatPositions(card.timeSignature) : []),
    [card],
  );
  const accentIndices = useMemo(
    () =>
      beatPositions
        .filter(({ isPrimaryAccent }) => isPrimaryAccent)
        .map(({ beatIndex }) => beatIndex),
    [beatPositions],
  );

  const prepare = useCallback(() => {
    if (!card) return;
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
      .catch((cause: unknown) =>
        playbackStore
          .getState()
          .fail(
            "initialization-failed",
            toUserAudioMessage(cause, "오디오를 준비하지 못했습니다."),
          ),
      );
  }, [audio, card, metronome, playbackStore]);

  useEffect(() => {
    prepare();
    return () => {
      if (!metronome) return;
      try {
        metronome.stop();
      } catch {
        // The engine may not have reached a startable state.
      }
      playbackStore.getState().reset();
    };
  }, [metronome, playbackStore, prepare]);

  useEffect(() => {
    if (!metronome) return;
    const subscription = metronome.addBeatListener((event) => {
      setCurrentBeatIndex(event.beatIndex);
    });
    return () => subscription.remove();
  }, [metronome]);

  // The engine renders from a meter and a tempo, so the words that belong to
  // this card's notes are handed over before it starts.
  useEffect(() => {
    if (!card || card.countMode !== "chant") {
      chantVoices.clear();
      return;
    }

    let isCurrent = true;
    void soundLibrary
      .chantVoicesFor(
        calculateChantSyllables(card.rhythmEvents, card.timeSignature),
        card.timeSignature.ticksPerBeat,
      )
      .then((voices) => {
        if (isCurrent) chantVoices.set(voices);
      })
      .catch(() => {
        if (isCurrent) chantVoices.clear();
      });

    return () => {
      isCurrent = false;
    };
  }, [card, chantVoices, soundLibrary]);

  const buildConfig = useCallback((): MetronomeConfig | null => {
    if (!card) return null;
    return {
      bpm: card.bpm,
      numerator: card.timeSignature.numerator,
      denominator: card.timeSignature.denominator,
      subdivision: 1,
      accents: beatPositions.map(({ isPrimaryAccent }) =>
        isPrimaryAccent ? 1 : 0,
      ),
      // The engine only knows how to click; a chant is carried by the
      // syllables handed over separately, not by the config.
      countMode: card.countMode === "chant" ? "click" : card.countMode,
      soundId: soundLibrary.selectedId(),
    };
  }, [beatPositions, card, soundLibrary]);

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
      const config = buildConfig();
      if (!config) return;
      metronome.start(config);
      playbackStore.getState().markPlaying();
    } catch (cause) {
      playbackStore
        .getState()
        .fail(
          "invalid-state",
          toUserAudioMessage(cause, "재생을 시작하지 못했습니다."),
        );
    }
  }, [audio, buildConfig, metronome, playbackStore]);

  const status = card ? toViewStatus(playbackStatus) : "preparing";
  const message =
    loadError ??
    playbackError?.message ??
    (audio.status === "ready" ? engineNotice(audio.adapters.engine) : null);

  return {
    title: card?.title ?? "마디 불러오는 중",
    bpm: card?.bpm ?? 80,
    meterLabel: card
      ? `${card.timeSignature.numerator}/${card.timeSignature.denominator}`
      : "-",
    beatCount: card?.timeSignature.numerator ?? 0,
    accentIndices,
    status: loadError ? "error" : status,
    isPlaying: playbackStatus === "playing",
    currentBeatIndex,
    message,
    togglePlayback,
    retry: () => {
      if (!card) {
        setLoadError(null);
        void load();
      } else prepare();
    },
  };
}

function toViewStatus(
  status: PlaybackViewStatus,
): PracticePlayerViewModel["status"] {
  if (status === "preparing") return "preparing";
  if (status === "playing") return "playing";
  if (status === "paused") return "paused";
  if (status === "suspended") return "suspended";
  if (status === "error") return "error";
  return "idle";
}
