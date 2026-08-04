import type {
  BeatEvent,
  MetronomeConfig,
  PitchSample,
  PlaybackState,
  TunerConfig,
} from "@hanmadi/audio-contracts";

import NativeMetronomeModule from "../specs/NativeMetronome";
import NativeTunerModule from "../specs/NativeTuner";
import type { NativeAudioBindings } from "./createNativeAudioAdapters";

const playbackStatuses = new Set<PlaybackState["status"]>([
  "unprepared",
  "ready",
  "playing",
  "paused",
  "stopped",
  "suspended",
  "error",
]);

function toPlaybackState(
  payload: Awaited<
    ReturnType<NonNullable<typeof NativeMetronomeModule>["getPlaybackState"]>
  >,
): PlaybackState {
  if (!playbackStatuses.has(payload.status as PlaybackState["status"])) {
    return { status: "error", errorCode: "invalid-native-playback-state" };
  }

  return payload as PlaybackState;
}

export function loadNativeAudioBindings(): NativeAudioBindings {
  const metronomeModule = NativeMetronomeModule;
  const tunerModule = NativeTunerModule;

  return {
    metronome: metronomeModule
      ? {
          prepare: () => metronomeModule.prepare(),
          start: (config: MetronomeConfig) => metronomeModule.start(config),
          pause: () => metronomeModule.pause(),
          resume: () => metronomeModule.resume(),
          stop: () => metronomeModule.stop(),
          updateBpm: (bpm) => metronomeModule.updateBpm(bpm),
          updatePattern: (config: MetronomeConfig) =>
            metronomeModule.updatePattern(config),
          getPlaybackState: async () =>
            toPlaybackState(await metronomeModule.getPlaybackState()),
          onBeat: (listener) =>
            metronomeModule.onBeat((event) => listener(event as BeatEvent)),
        }
      : null,
    tuner: tunerModule
      ? {
          prepare: () => tunerModule.prepare(),
          start: (config: TunerConfig) => tunerModule.start(config),
          stop: () => tunerModule.stop(),
          setReferenceFrequency: (hz) => tunerModule.setReferenceFrequency(hz),
          onPitch: (listener) =>
            tunerModule.onPitch((sample) => listener(sample as PitchSample)),
        }
      : null,
  };
}
