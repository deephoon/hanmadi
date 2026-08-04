import { describe, expect, it, vi } from "vitest";

import {
  AudioContractError,
  MockNativeMetronome,
  MockNativeTuner,
  type BeatEvent,
  type MetronomeConfig,
  type PlaybackState,
} from "@hanmadi/audio-contracts";

import {
  NativeAudioUnavailableError,
  createAudioAdapters,
  createNativeMetronomeAdapter,
  type NativeMetronomeBinding,
} from "./adapters/createNativeAudioAdapters";

const validConfig: MetronomeConfig = {
  bpm: 96,
  numerator: 4,
  denominator: 4,
  subdivision: 1,
  accents: [1, 0, 0, 0],
  countMode: "click",
  soundId: "default-click",
};

function createMetronomeBinding(): NativeMetronomeBinding {
  return {
    prepare: vi.fn(async () => undefined),
    start: vi.fn(),
    pause: vi.fn(),
    resume: vi.fn(),
    stop: vi.fn(),
    updateBpm: vi.fn(),
    updatePattern: vi.fn(),
    getPlaybackState: vi.fn(async (): Promise<PlaybackState> => ({
      status: "ready",
    })),
    onBeat: vi.fn(() => ({ remove: vi.fn() })),
  };
}

describe("native audio adapters", () => {
  it("uses deterministic mocks only when mock mode is explicit", () => {
    const adapters = createAudioAdapters({ mode: "mock" });

    expect(adapters.isMock).toBe(true);
    expect(adapters.metronome).toBeInstanceOf(MockNativeMetronome);
    expect(adapters.tuner).toBeInstanceOf(MockNativeTuner);
  });

  it("does not silently replace unavailable native bindings with mocks", () => {
    expect(() =>
      createAudioAdapters({
        mode: "native",
        bindings: { metronome: null, tuner: null },
      }),
    ).toThrow(NativeAudioUnavailableError);
  });

  it("validates BPM before calling the native binding", () => {
    const binding = createMetronomeBinding();
    const metronome = createNativeMetronomeAdapter(binding);

    expect(() => metronome.start({ ...validConfig, bpm: 500 })).toThrow(
      AudioContractError,
    );
    expect(binding.start).not.toHaveBeenCalled();
  });

  it("forwards beat telemetry and removes the native listener", () => {
    const nativeRemove = vi.fn();
    let emitBeat: ((event: BeatEvent) => void) | undefined;
    const binding: NativeMetronomeBinding = {
      ...createMetronomeBinding(),
      onBeat: vi.fn((listener) => {
        emitBeat = listener;
        return { remove: nativeRemove };
      }),
    };
    const metronome = createNativeMetronomeAdapter(binding);
    const listener = vi.fn();
    const subscription = metronome.addBeatListener(listener);
    const event: BeatEvent = {
      sequence: 1,
      beatIndex: 0,
      subdivisionIndex: 0,
      nativeTimestampSeconds: 2.5,
      samplePosition: 120_000,
    };

    emitBeat?.(event);
    subscription.remove();

    expect(listener).toHaveBeenCalledWith(event);
    expect(nativeRemove).toHaveBeenCalledOnce();
  });
});
