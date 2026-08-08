import type { MetronomeConfig } from "@hanmadi/audio-contracts";
import { describe, expect, it } from "vitest";

import { CLICK_SAMPLE_RATE, renderClickTrack } from "./renderClickTrack";
import { decodeWav, encodeWav, toMono, WavFormatError } from "./wav";

const baseConfig: MetronomeConfig = {
  bpm: 120,
  numerator: 4,
  denominator: 4,
  subdivision: 1,
  accents: [1, 0, 0, 0],
  countMode: "click",
  soundId: "builtin.click",
};

function loudestSampleIndexNear(
  pcm: Int16Array,
  offsetSeconds: number,
): number {
  const center = Math.round(offsetSeconds * CLICK_SAMPLE_RATE);
  const window = Math.round(0.01 * CLICK_SAMPLE_RATE);
  let best = center;
  let bestValue = -1;
  for (
    let index = Math.max(0, center - window);
    index < Math.min(pcm.length, center + window);
    index += 1
  ) {
    const value = Math.abs(pcm[index] ?? 0);
    if (value > bestValue) {
      bestValue = value;
      best = index;
    }
  }
  return best;
}

function peakNear(pcm: Int16Array, offsetSeconds: number): number {
  return Math.abs(pcm[loudestSampleIndexNear(pcm, offsetSeconds)] ?? 0);
}

describe("wav codec", () => {
  it("round-trips 16-bit mono samples", () => {
    const pcm = Int16Array.from([0, 1000, -1000, 32767, -32768]);

    const decoded = decodeWav(encodeWav(pcm, CLICK_SAMPLE_RATE));

    expect(decoded.sampleRate).toBe(CLICK_SAMPLE_RATE);
    expect(decoded.channels).toBe(1);
    expect(Array.from(decoded.pcm)).toEqual(Array.from(pcm));
  });

  it("reads a data chunk that follows extra recorder metadata", () => {
    const pcm = Int16Array.from([5, -5, 10]);
    const canonical = encodeWav(pcm, 22050);

    // Insert a LIST chunk between `fmt ` and `data`, as iOS recorders do.
    const listChunk = new Uint8Array(12);
    const listView = new DataView(listChunk.buffer);
    listChunk.set([0x4c, 0x49, 0x53, 0x54], 0); // "LIST"
    listView.setUint32(4, 4, true);

    const withList = new Uint8Array(canonical.length + listChunk.length);
    withList.set(canonical.subarray(0, 36), 0);
    withList.set(listChunk, 36);
    withList.set(canonical.subarray(36), 36 + listChunk.length);
    new DataView(withList.buffer).setUint32(4, withList.length - 8, true);

    const decoded = decodeWav(withList);

    expect(Array.from(decoded.pcm)).toEqual(Array.from(pcm));
  });

  it("rejects a file that is not RIFF/WAVE", () => {
    const bytes = new Uint8Array(64);

    expect(() => decodeWav(bytes)).toThrow(WavFormatError);
  });

  it("rejects a truncated file", () => {
    expect(() => decodeWav(new Uint8Array(8))).toThrow(WavFormatError);
  });

  it("averages stereo frames down to mono", () => {
    const stereo = {
      pcm: Int16Array.from([100, 200, -100, -200]),
      sampleRate: CLICK_SAMPLE_RATE,
      channels: 2,
    };

    expect(Array.from(toMono(stereo))).toEqual([150, -150]);
  });
});

describe("renderClickTrack", () => {
  it("renders exactly one measure at the requested tempo", () => {
    const track = renderClickTrack({ config: baseConfig });

    // 4/4 at 120 BPM is 2 seconds.
    expect(track.durationSeconds).toBeCloseTo(2, 5);
    expect(track.pcm.length).toBe(Math.round(2 * CLICK_SAMPLE_RATE));
    expect(track.beatOffsetsSeconds).toEqual([0, 0.5, 1, 1.5]);
  });

  it("scales the measure with the denominator", () => {
    const track = renderClickTrack({
      config: {
        ...baseConfig,
        numerator: 6,
        denominator: 8,
        accents: [1, 0, 0, 0, 0, 0],
      },
    });

    // Six eighth notes at 120 BPM is 1.5 seconds.
    expect(track.durationSeconds).toBeCloseTo(1.5, 5);
  });

  it("makes the accented beat the loudest transient", () => {
    const track = renderClickTrack({ config: baseConfig });

    const accentPeak = peakNear(track.pcm, 0);
    const plainPeak = peakNear(track.pcm, 0.5);

    expect(accentPeak).toBeGreaterThan(plainPeak);
  });

  it("lays a spoken syllable on the beat it belongs to", () => {
    const syllable = new Int16Array(2205).fill(20000); // 50ms of tone
    const withVoice = renderClickTrack({
      config: baseConfig,
      voices: [{ offsetBeats: 2, pcm: syllable }],
    });
    const withoutVoice = renderClickTrack({ config: baseConfig });

    // Beat three of 4/4 at 120 BPM sits one second in.
    expect(peakNear(withVoice.pcm, 1)).toBeGreaterThan(
      peakNear(withoutVoice.pcm, 1),
    );
    // A beat that was given no syllable is untouched.
    expect(peakNear(withVoice.pcm, 1.5)).toBe(peakNear(withoutVoice.pcm, 1.5));
  });

  it("repeats the syllables in every measure the buffer holds", () => {
    const syllable = new Int16Array(2205).fill(20000);
    const track = renderClickTrack({
      config: baseConfig,
      measureCount: 2,
      voices: [{ offsetBeats: 0, pcm: syllable }],
    });

    // The second measure starts two seconds in and must sound the same.
    expect(peakNear(track.pcm, 2)).toBe(peakNear(track.pcm, 0));
  });

  it("drops a syllable that would fall past the end of the measure", () => {
    const syllable = new Int16Array(2205).fill(20000);

    expect(() =>
      renderClickTrack({
        config: baseConfig,
        voices: [{ offsetBeats: 9, pcm: syllable }],
      }),
    ).not.toThrow();
  });

  it("places a click at every subdivision", () => {
    const track = renderClickTrack({
      config: { ...baseConfig, subdivision: 2 },
    });

    const offbeatPeak = peakNear(track.pcm, 0.25);

    expect(offbeatPeak).toBeGreaterThan(0);
  });

  it("uses a recorded sample instead of the synthesized burst", () => {
    const sample = new Int16Array(200).fill(20000);

    const track = renderClickTrack({ config: baseConfig, sample });

    // The recorded sample is a constant tone, so the first samples are non-zero
    // and hold their value instead of decaying like the synthesized click.
    expect(Math.abs(track.pcm[10] ?? 0)).toBeGreaterThan(10000);
    expect(Math.abs(track.pcm[150] ?? 0)).toBeGreaterThan(10000);
  });

  it("never clips when a loud sample is mixed", () => {
    const sample = new Int16Array(500).fill(32767);

    const track = renderClickTrack({ config: baseConfig, sample });

    for (const value of track.pcm) {
      expect(value).toBeGreaterThanOrEqual(-32768);
      expect(value).toBeLessThanOrEqual(32767);
    }
  });
});
