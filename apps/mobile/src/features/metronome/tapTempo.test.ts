import { describe, expect, it } from "vitest";

import { collectTaps, estimateTempo, TAP_RESET_MS } from "./tapTempo";

describe("collectTaps", () => {
  it("keeps taps that belong to the same count", () => {
    const taps = [1000, 1500].reduce<readonly number[]>(
      (acc, timestamp) => collectTaps(acc, timestamp),
      [],
    );

    expect(taps).toEqual([1000, 1500]);
  });

  it("starts a new count after a long pause", () => {
    const taps = collectTaps([1000, 1500], 1500 + TAP_RESET_MS + 1);

    expect(taps).toEqual([1500 + TAP_RESET_MS + 1]);
  });

  it("remembers only the most recent taps", () => {
    const taps = [0, 500, 1000, 1500, 2000, 2500, 3000].reduce<
      readonly number[]
    >((acc, timestamp) => collectTaps(acc, timestamp), []);

    expect(taps).toHaveLength(5);
    expect(taps.at(-1)).toBe(3000);
  });
});

describe("estimateTempo", () => {
  it("needs two taps before guessing a tempo", () => {
    expect(estimateTempo([1000])).toBeNull();
  });

  it("reads 120 BPM from half-second taps", () => {
    expect(estimateTempo([0, 500, 1000, 1500])).toBe(120);
  });

  it("averages uneven taps instead of following the last one", () => {
    expect(estimateTempo([0, 480, 1020, 1500])).toBe(120);
  });

  it("clamps a frantic tap to the supported maximum", () => {
    expect(estimateTempo([0, 50, 100])).toBe(300);
  });

  it("clamps a very slow tap to the supported minimum", () => {
    expect(estimateTempo([0, 5000, 10000])).toBe(30);
  });

  it("ignores duplicate timestamps rather than dividing by zero", () => {
    expect(estimateTempo([1000, 1000])).toBeNull();
  });
});
