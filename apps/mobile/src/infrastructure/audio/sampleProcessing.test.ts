import { describe, expect, it } from "vitest";

import { CLICK_SAMPLE_RATE } from "./renderClickTrack";
import {
  MAX_CLICK_MS,
  limitDuration,
  normalizePeak,
  prepareClickSample,
  resample,
  trimSilence,
} from "./sampleProcessing";

function peakOf(pcm: Int16Array): number {
  let peak = 0;
  for (const value of pcm) peak = Math.max(peak, Math.abs(value));
  return peak;
}

describe("trimSilence", () => {
  it("removes leading and trailing silence around the transient", () => {
    const pcm = Int16Array.from([0, 5, 20000, -18000, 3, 0]);

    expect(Array.from(trimSilence(pcm))).toEqual([20000, -18000]);
  });

  it("returns an empty buffer when the recording is all silence", () => {
    const pcm = new Int16Array(100);

    expect(trimSilence(pcm)).toHaveLength(0);
  });
});

describe("limitDuration", () => {
  it("caps a long recording and fades the cut", () => {
    const sampleRate = 1000;
    const pcm = new Int16Array(sampleRate).fill(10000);

    const limited = limitDuration(pcm, sampleRate, 100);

    expect(limited).toHaveLength(100);
    expect(Math.abs(limited[99] ?? 0)).toBeLessThan(10000);
  });

  it("leaves a short recording untouched", () => {
    const pcm = Int16Array.from([1, 2, 3]);

    expect(limitDuration(pcm, 1000, MAX_CLICK_MS)).toBe(pcm);
  });
});

describe("normalizePeak", () => {
  it("raises a quiet recording to a consistent level", () => {
    const pcm = Int16Array.from([1000, -500, 800]);

    expect(peakOf(normalizePeak(pcm))).toBeGreaterThan(20000);
  });

  it("never exceeds full scale", () => {
    const pcm = Int16Array.from([32767, -32768]);

    const normalized = normalizePeak(pcm);

    expect(peakOf(normalized)).toBeLessThanOrEqual(32767);
  });

  it("leaves an all-silent buffer alone", () => {
    const pcm = new Int16Array(10);

    expect(normalizePeak(pcm)).toBe(pcm);
  });
});

describe("resample", () => {
  it("stretches to the target rate", () => {
    const pcm = Int16Array.from([0, 100, 200, 300]);

    expect(resample(pcm, 1000, 2000)).toHaveLength(8);
  });

  it("returns the input untouched when rates already match", () => {
    const pcm = Int16Array.from([1, 2]);

    expect(resample(pcm, 44100, 44100)).toBe(pcm);
  });
});

describe("prepareClickSample", () => {
  it("produces a mono click at the renderer sample rate", () => {
    const frames = 22050; // one second at 22.05kHz
    const pcm = new Int16Array(frames * 2);
    for (let frame = 0; frame < frames; frame += 1) {
      const value = frame > 1000 && frame < 3000 ? 4000 : 0;
      pcm[frame * 2] = value;
      pcm[frame * 2 + 1] = value;
    }

    const sample = prepareClickSample({ pcm, sampleRate: 22050, channels: 2 });

    expect(sample.length).toBeGreaterThan(0);
    expect(sample.length).toBeLessThanOrEqual(
      Math.round((MAX_CLICK_MS / 1000) * CLICK_SAMPLE_RATE),
    );
    expect(peakOf(sample)).toBeGreaterThan(20000);
  });

  it("drops the audio before the trim point instead of the wanted click", () => {
    // A bump at 0-10ms (the noise of starting the recording) and the click the
    // user actually wants at 500ms.
    const pcm = new Int16Array(CLICK_SAMPLE_RATE);
    pcm.fill(30000, 0, 441);
    pcm.fill(8000, 22050, 22491);
    const audio = { pcm, sampleRate: CLICK_SAMPLE_RATE, channels: 1 };

    const untrimmed = prepareClickSample(audio);
    const trimmed = prepareClickSample(audio, 100);

    // Untrimmed, the leading bump anchors the sample and the 400ms cap keeps
    // everything up to it; trimming past the bump leaves only the real click.
    expect(untrimmed.length).toBeGreaterThan(10000);
    expect(trimmed.length).toBe(441);
  });

  it("ignores a trim point that would cut the whole recording", () => {
    const pcm = new Int16Array(CLICK_SAMPLE_RATE);
    pcm.fill(8000, 0, 441);

    const sample = prepareClickSample(
      { pcm, sampleRate: CLICK_SAMPLE_RATE, channels: 1 },
      2000,
    );

    expect(sample).toHaveLength(0);
  });
});
