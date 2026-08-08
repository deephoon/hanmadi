/** Mirrors `assertValidBpm` in @hanmadi/audio-contracts. */
const MIN_BPM = 30;
const MAX_BPM = 300;

/** A longer gap means the user started a new count, not a slower one. */
export const TAP_RESET_MS = 2500;

/** Averaging more than this makes the reading sluggish to correct. */
const MAX_INTERVALS = 4;

/**
 * Keeps only the taps that belong to the current count.
 *
 * Kept separate from the estimate so the screen can hold a small, predictable
 * history instead of an unbounded list of timestamps.
 */
export function collectTaps(
  previous: readonly number[],
  timestampMs: number,
): readonly number[] {
  const last = previous.at(-1);
  const taps =
    last !== undefined && timestampMs - last > TAP_RESET_MS
      ? []
      : [...previous];

  taps.push(timestampMs);
  return taps.slice(-(MAX_INTERVALS + 1));
}

/**
 * Averages the intervals between taps. Returns null until two taps exist, so
 * the caller can leave the tempo untouched rather than guess from one press.
 */
export function estimateTempo(taps: readonly number[]): number | null {
  if (taps.length < 2) return null;

  let total = 0;
  let count = 0;
  for (let index = 1; index < taps.length; index += 1) {
    const interval = (taps[index] ?? 0) - (taps[index - 1] ?? 0);
    if (interval <= 0) continue;
    total += interval;
    count += 1;
  }
  if (count === 0) return null;

  const bpm = Math.round(60000 / (total / count));
  return Math.min(MAX_BPM, Math.max(MIN_BPM, bpm));
}
