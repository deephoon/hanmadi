import {
  MockNativeMetronome,
  MockNativeTuner,
  assertValidBpm,
  assertValidMetronomeConfig,
  assertValidReferenceFrequency,
  assertValidTunerConfig,
  type BeatListener,
  type MetronomeConfig,
  type NativeMetronome,
  type NativeTuner,
  type PitchListener,
  type PlaybackState,
  type Subscription,
  type TunerConfig,
} from "@hanmadi/audio-contracts";

export interface NativeMetronomeBinding {
  prepare(): Promise<void>;
  start(config: MetronomeConfig): void;
  pause(): void;
  resume(): void;
  stop(): void;
  updateBpm(bpm: number): void;
  updatePattern(config: MetronomeConfig): void;
  getPlaybackState(): Promise<PlaybackState>;
  onBeat(listener: BeatListener): Subscription;
}

export interface NativeTunerBinding {
  prepare(): Promise<void>;
  start(config: TunerConfig): void;
  stop(): void;
  setReferenceFrequency(hz: number): void;
  onPitch(listener: PitchListener): Subscription;
}

export type NativeAudioBindings = {
  readonly metronome: NativeMetronomeBinding | null;
  readonly tuner: NativeTunerBinding | null;
};

export class NativeAudioUnavailableError extends Error {
  /** Screens map this to product copy; the message itself is for developers. */
  readonly moduleName: "metronome" | "tuner";

  constructor(moduleName: "metronome" | "tuner") {
    super(`The native ${moduleName} module is not linked in this build`);
    this.name = "NativeAudioUnavailableError";
    this.moduleName = moduleName;
  }
}

export function createNativeMetronomeAdapter(
  binding: NativeMetronomeBinding,
): NativeMetronome {
  return {
    prepare: () => binding.prepare(),
    start: (config) => {
      assertValidMetronomeConfig(config);
      binding.start(config);
    },
    pause: () => binding.pause(),
    resume: () => binding.resume(),
    stop: () => binding.stop(),
    updateBpm: (bpm) => {
      assertValidBpm(bpm);
      binding.updateBpm(bpm);
    },
    updatePattern: (config) => {
      assertValidMetronomeConfig(config);
      binding.updatePattern(config);
    },
    getPlaybackState: () => binding.getPlaybackState(),
    addBeatListener: (listener) => binding.onBeat(listener),
  };
}

export function createNativeTunerAdapter(
  binding: NativeTunerBinding,
): NativeTuner {
  return {
    prepare: () => binding.prepare(),
    start: (config) => {
      assertValidTunerConfig(config);
      binding.start(config);
    },
    stop: () => binding.stop(),
    setReferenceFrequency: (hz) => {
      assertValidReferenceFrequency(hz);
      binding.setReferenceFrequency(hz);
    },
    addPitchListener: (listener) => binding.onPitch(listener),
  };
}

/**
 * `native` is the product engine. `device` is the Expo-runtime engine that loops
 * a rendered measure; it makes sound without a linked Turbo Module but does not
 * prove timing. `mock` is silent and selected only by an explicit flag.
 */
export type AudioEngine = "native" | "device" | "mock";

export type AudioAdapters = {
  readonly metronome: NativeMetronome;
  readonly tuner: NativeTuner;
  readonly engine: AudioEngine;
  readonly isMock: boolean;
};

export type AudioAdapterOptions =
  | { readonly mode: "mock" }
  | { readonly mode: "native"; readonly bindings: NativeAudioBindings }
  | {
      readonly mode: "device";
      readonly metronome: NativeMetronome;
      readonly tuner: NativeTuner;
    };

export function createAudioAdapters(
  options: AudioAdapterOptions,
): AudioAdapters {
  if (options.mode === "mock") {
    return {
      metronome: new MockNativeMetronome(),
      tuner: new MockNativeTuner(),
      engine: "mock",
      isMock: true,
    };
  }

  if (options.mode === "device") {
    return {
      metronome: options.metronome,
      tuner: options.tuner,
      engine: "device",
      isMock: false,
    };
  }

  if (!options.bindings.metronome)
    throw new NativeAudioUnavailableError("metronome");
  if (!options.bindings.tuner) throw new NativeAudioUnavailableError("tuner");

  return {
    metronome: createNativeMetronomeAdapter(options.bindings.metronome),
    tuner: createNativeTunerAdapter(options.bindings.tuner),
    engine: "native",
    isMock: false,
  };
}
