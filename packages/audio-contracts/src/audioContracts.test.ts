import { describe, expect, it } from "vitest";

import {
  AudioContractError,
  MockNativeMetronome,
  MockNativeTuner,
  type MetronomeConfig,
  type PitchSample,
} from "./index";

const baseConfig: MetronomeConfig = {
  bpm: 80,
  numerator: 4,
  denominator: 4,
  subdivision: 1,
  accents: [1, 0, 0, 0],
  countMode: "number",
  soundId: "stick",
};

const stablePitch: PitchSample = {
  frequencyHz: 440,
  noteName: "A4",
  cents: 0,
  confidence: 0.98,
  inputLevel: 0.7,
  nativeTimestampSeconds: 12.5,
};

describe("MockNativeMetronome", () => {
  it("requires prepare before start", () => {
    const metronome = new MockNativeMetronome();

    expect(() => metronome.start(baseConfig)).toThrowError(
      new AudioContractError(
        "not-prepared",
        "Metronome must be prepared before start",
      ),
    );
  });

  it("supports prepare, start, pause, resume, and stop transitions", async () => {
    const metronome = new MockNativeMetronome();

    await metronome.prepare();
    expect(await metronome.getPlaybackState()).toMatchObject({
      status: "ready",
    });

    metronome.start(baseConfig);
    expect(await metronome.getPlaybackState()).toMatchObject({
      status: "playing",
      bpm: 80,
    });

    metronome.pause();
    expect(await metronome.getPlaybackState()).toMatchObject({
      status: "paused",
    });

    metronome.resume();
    expect(await metronome.getPlaybackState()).toMatchObject({
      status: "playing",
    });

    metronome.stop();
    expect(await metronome.getPlaybackState()).toMatchObject({
      status: "stopped",
    });
  });

  it.each([29, 0, 301, Number.NaN])(
    "rejects BPM outside 30 through 300: %s",
    async (bpm) => {
      const metronome = new MockNativeMetronome();
      await metronome.prepare();

      expect(() => metronome.start({ ...baseConfig, bpm })).toThrowError(
        AudioContractError,
      );
    },
  );

  it("updates BPM while preserving the playback phase sequence", async () => {
    const metronome = new MockNativeMetronome();
    await metronome.prepare();
    metronome.start(baseConfig);
    metronome.emitBeat({
      sequence: 4,
      beatIndex: 0,
      subdivisionIndex: 0,
      nativeTimestampSeconds: 10,
      samplePosition: 480_000,
    });

    metronome.updateBpm(96);

    expect(await metronome.getPlaybackState()).toMatchObject({
      status: "playing",
      bpm: 96,
      lastBeatSequence: 4,
    });
  });

  it("suspends on background and requires explicit resume", async () => {
    const metronome = new MockNativeMetronome();
    await metronome.prepare();
    metronome.start(baseConfig);

    metronome.simulateAppBackground();
    expect(await metronome.getPlaybackState()).toMatchObject({
      status: "suspended",
      suspensionReason: "background",
    });

    metronome.resume();
    expect(await metronome.getPlaybackState()).toMatchObject({
      status: "playing",
    });
  });

  it("keeps interruption recovery paused until resume is requested", async () => {
    const metronome = new MockNativeMetronome();
    await metronome.prepare();
    metronome.start(baseConfig);

    metronome.simulateInterruption("began");
    expect(await metronome.getPlaybackState()).toMatchObject({
      status: "suspended",
      suspensionReason: "interruption",
    });

    metronome.simulateInterruption("ended");
    expect(await metronome.getPlaybackState()).toMatchObject({
      status: "paused",
    });
  });
});

describe("MockNativeTuner", () => {
  it("requires prepare before start", () => {
    const tuner = new MockNativeTuner();

    expect(() =>
      tuner.start({
        referenceA4Hz: 440,
        minimumFrequencyHz: 27.5,
        maximumFrequencyHz: 4_186,
      }),
    ).toThrowError(AudioContractError);
  });

  it("removes a pitch listener idempotently", async () => {
    const tuner = new MockNativeTuner();
    const received: PitchSample[] = [];
    const subscription = tuner.addPitchListener((sample) =>
      received.push(sample),
    );
    await tuner.prepare();
    tuner.start({
      referenceA4Hz: 440,
      minimumFrequencyHz: 27.5,
      maximumFrequencyHz: 4_186,
    });

    tuner.emitPitch(stablePitch);
    subscription.remove();
    subscription.remove();
    tuner.emitPitch({ ...stablePitch, frequencyHz: 441 });

    expect(received).toEqual([stablePitch]);
  });

  it("models no input and interruption without manufacturing pitch samples", async () => {
    const tuner = new MockNativeTuner();
    await tuner.prepare();
    tuner.start({
      referenceA4Hz: 440,
      minimumFrequencyHz: 27.5,
      maximumFrequencyHz: 4_186,
    });

    expect(tuner.getAnalysisState()).toEqual({ status: "listening-no-input" });

    tuner.simulateInterruption("began");
    expect(tuner.getAnalysisState()).toEqual({ status: "interrupted" });

    tuner.simulateInterruption("ended");
    expect(tuner.getAnalysisState()).toEqual({ status: "listening-no-input" });
  });

  it.each([399, 481, Number.NaN])(
    "rejects invalid A4 reference frequency: %s",
    async (hz) => {
      const tuner = new MockNativeTuner();
      await tuner.prepare();

      expect(() => tuner.setReferenceFrequency(hz)).toThrowError(
        AudioContractError,
      );
    },
  );
});
