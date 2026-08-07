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

describe("metronome configuration validation", () => {
  function prepared(): MockNativeMetronome {
    const metronome = new MockNativeMetronome();
    void metronome.prepare();
    return metronome;
  }

  it("accepts the documented BPM boundaries and rejects everything outside", () => {
    const metronome = prepared();
    expect(() => metronome.start({ ...baseConfig, bpm: 30 })).not.toThrow();

    metronome.stop();
    expect(() => metronome.start({ ...baseConfig, bpm: 300 })).not.toThrow();

    metronome.stop();
    for (const bpm of [29, 301, Number.NaN, Number.POSITIVE_INFINITY]) {
      expect(() => metronome.start({ ...baseConfig, bpm })).toThrow(
        AudioContractError,
      );
    }
  });

  it("requires the accent pattern to match numerator times subdivision", () => {
    const metronome = prepared();
    expect(() =>
      metronome.start({ ...baseConfig, subdivision: 2, accents: [1, 0, 0, 0] }),
    ).toThrow(AudioContractError);

    expect(() =>
      metronome.start({
        ...baseConfig,
        subdivision: 2,
        accents: [1, 0, 0, 0, 0, 0, 0, 0],
      }),
    ).not.toThrow();
  });

  it("rejects a non-positive or fractional subdivision", () => {
    const metronome = prepared();
    for (const subdivision of [0, -1, 1.5]) {
      expect(() =>
        metronome.start({
          ...baseConfig,
          subdivision,
          accents: baseConfig.accents,
        }),
      ).toThrow(AudioContractError);
    }
  });

  it("rejects an unsupported denominator and a blank sound id", () => {
    const metronome = prepared();
    expect(() => metronome.start({ ...baseConfig, denominator: 3 })).toThrow(
      AudioContractError,
    );
    expect(() => metronome.start({ ...baseConfig, soundId: "  " })).toThrow(
      AudioContractError,
    );
  });

  it("rejects an out-of-range BPM update without changing the reported state", async () => {
    const metronome = prepared();
    metronome.start(baseConfig);

    expect(() => metronome.updateBpm(301)).toThrow(AudioContractError);
    await expect(metronome.getPlaybackState()).resolves.toMatchObject({
      status: "playing",
      bpm: 80,
    });
  });
});

describe("tuner configuration validation", () => {
  function preparedTuner(): MockNativeTuner {
    const tuner = new MockNativeTuner();
    void tuner.prepare();
    return tuner;
  }

  const baseTunerConfig = {
    referenceA4Hz: 440,
    minimumFrequencyHz: 40,
    maximumFrequencyHz: 2000,
  };

  it("accepts the documented reference frequency boundaries", () => {
    const tuner = preparedTuner();
    expect(() =>
      tuner.start({ ...baseTunerConfig, referenceA4Hz: 400 }),
    ).not.toThrow();

    tuner.stop();
    expect(() =>
      tuner.start({ ...baseTunerConfig, referenceA4Hz: 480 }),
    ).not.toThrow();

    tuner.stop();
    for (const referenceA4Hz of [399, 481, Number.NaN]) {
      expect(() => tuner.start({ ...baseTunerConfig, referenceA4Hz })).toThrow(
        AudioContractError,
      );
    }
  });

  it("rejects an inverted or non-positive analysis range", () => {
    const tuner = preparedTuner();
    expect(() =>
      tuner.start({
        ...baseTunerConfig,
        minimumFrequencyHz: 2000,
        maximumFrequencyHz: 40,
      }),
    ).toThrow(AudioContractError);

    expect(() =>
      tuner.start({ ...baseTunerConfig, minimumFrequencyHz: 0 }),
    ).toThrow(AudioContractError);
  });

  it("rejects an out-of-range reference frequency change while listening", () => {
    const tuner = preparedTuner();
    tuner.start(baseTunerConfig);

    expect(() => tuner.setReferenceFrequency(520)).toThrow(AudioContractError);
    expect(() => tuner.setReferenceFrequency(442)).not.toThrow();
  });
});
