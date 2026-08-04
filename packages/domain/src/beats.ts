import { assertValidTimeSignature } from "./timeSignature";
import type { BeatPosition, CountLabel, TimeSignature } from "./types";

export function calculateBeatPositions(
  timeSignature: TimeSignature,
): readonly BeatPosition[] {
  assertValidTimeSignature(timeSignature);

  return Array.from({ length: timeSignature.numerator }, (_, beatIndex) => ({
    beatIndex,
    startTick: beatIndex * timeSignature.ticksPerBeat,
    isPrimaryAccent: beatIndex === 0,
  }));
}

export function calculateCountLabels(
  timeSignature: TimeSignature,
  subdivision = 1,
): readonly CountLabel[] {
  assertValidTimeSignature(timeSignature);
  if (!Number.isInteger(subdivision) || subdivision <= 0) {
    throw new RangeError("subdivision must be a positive integer");
  }
  if (timeSignature.ticksPerBeat % subdivision !== 0) {
    throw new RangeError("subdivision must divide ticksPerBeat exactly");
  }

  const tickStep = timeSignature.ticksPerBeat / subdivision;
  return Array.from(
    { length: timeSignature.numerator * subdivision },
    (_, position): CountLabel => {
      const beatIndex = Math.floor(position / subdivision);
      const subdivisionIndex = position % subdivision;
      const label =
        subdivisionIndex === 0
          ? String(beatIndex + 1)
          : subdivision === 2
            ? "&"
            : `+${subdivisionIndex + 1}`;
      return { tick: position * tickStep, label };
    },
  );
}
