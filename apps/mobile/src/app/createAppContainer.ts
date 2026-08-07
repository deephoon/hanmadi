import { createPlaybackStore } from "../application/playback/createPlaybackStore";
import type { SettingsStore } from "../application/settings/SettingsStore";
import { InMemorySettingsStore } from "../infrastructure/settings/InMemorySettingsStore";
import {
  createAudioAdapters,
  NativeAudioUnavailableError,
  type AudioAdapters,
  type NativeAudioBindings,
} from "../native/adapters/createNativeAudioAdapters";
import { resolveAudioMode, type AudioMode } from "./audioMode";

/**
 * Resolving the real Turbo Module bindings pulls in React Native, so that step
 * belongs to `AppContainerProvider`. Defaulting to no bindings here keeps the
 * container testable in a plain Node environment and, in native mode, yields the
 * same honest "unavailable" result that an unlinked build would.
 */
const NO_BINDINGS: NativeAudioBindings = { metronome: null, tuner: null };

/**
 * Audio availability is part of the container's value, not an exception thrown
 * during construction. The app must still start — and say so honestly — when no
 * native audio module is registered.
 */
export type AudioResolution =
  | { readonly status: "ready"; readonly adapters: AudioAdapters }
  | { readonly status: "unavailable"; readonly reason: string };

export type AppContainer = {
  readonly audio: AudioResolution;
  readonly settings: SettingsStore;
  readonly playbackStore: ReturnType<typeof createPlaybackStore>;
};

export type AppContainerOptions = {
  readonly mode?: AudioMode;
  readonly bindings?: NativeAudioBindings;
  readonly settings?: SettingsStore;
};

function resolveAudio(
  mode: AudioMode,
  bindings: NativeAudioBindings,
): AudioResolution {
  try {
    const adapters =
      mode === "mock"
        ? createAudioAdapters({ mode: "mock" })
        : createAudioAdapters({ mode: "native", bindings });
    return { status: "ready", adapters };
  } catch (cause) {
    if (cause instanceof NativeAudioUnavailableError) {
      return { status: "unavailable", reason: cause.message };
    }
    throw cause;
  }
}

export function createAppContainer(
  options: AppContainerOptions = {},
): AppContainer {
  const mode = options.mode ?? resolveAudioMode();
  const bindings = options.bindings ?? NO_BINDINGS;

  return {
    audio: resolveAudio(mode, bindings),
    settings: options.settings ?? new InMemorySettingsStore(),
    playbackStore: createPlaybackStore(),
  };
}
