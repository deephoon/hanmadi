import {
  SUPPORTED_DENOMINATORS,
  WHOLE_NOTE_TICKS,
  type TimeSignature,
  type TimeSignatureDenominator,
  type TimeSignatureInput,
} from "./types";

function assertPositiveInteger(value: number, field: string): void {
  if (!Number.isInteger(value) || value <= 0) {
    throw new RangeError(`${field} must be a positive integer`);
  }
}

function isSupportedDenominator(
  value: number,
): value is TimeSignatureDenominator {
  return SUPPORTED_DENOMINATORS.some((denominator) => denominator === value);
}

export function calculateMeasureCapacity(input: TimeSignatureInput): number {
  assertPositiveInteger(input.numerator, "numerator");
  assertPositiveInteger(input.denominator, "denominator");

  if (!isSupportedDenominator(input.denominator)) {
    throw new RangeError("denominator must be one of 2, 4, 8, or 16");
  }

  return input.numerator * (WHOLE_NOTE_TICKS / input.denominator);
}

export function createTimeSignature(
  numerator: number,
  denominator: number,
): TimeSignature {
  const totalMeasureTicks = calculateMeasureCapacity({
    numerator,
    denominator,
  });

  if (!isSupportedDenominator(denominator)) {
    throw new RangeError("denominator must be one of 2, 4, 8, or 16");
  }

  return {
    numerator,
    denominator,
    ticksPerBeat: WHOLE_NOTE_TICKS / denominator,
    totalMeasureTicks,
  };
}

export function assertValidTimeSignature(timeSignature: TimeSignature): void {
  const expectedCapacity = calculateMeasureCapacity(timeSignature);
  const expectedTicksPerBeat = WHOLE_NOTE_TICKS / timeSignature.denominator;

  if (
    timeSignature.ticksPerBeat !== expectedTicksPerBeat ||
    timeSignature.totalMeasureTicks !== expectedCapacity
  ) {
    throw new RangeError("time signature derived tick values are inconsistent");
  }
}
