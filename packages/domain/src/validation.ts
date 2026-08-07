import { assertValidTimeSignature } from "./timeSignature";
import type {
  MeasureIssue,
  MeasureValidation,
  MeasureValidationStatus,
  RhythmEvent,
  TimeSignature,
} from "./types";

function isValidEvent(event: RhythmEvent): boolean {
  return (
    event.id.trim().length > 0 &&
    (event.type === "note" || event.type === "rest") &&
    Number.isInteger(event.durationTicks) &&
    event.durationTicks > 0 &&
    Number.isInteger(event.startTick) &&
    event.startTick >= 0
  );
}

function statusFromIssues(
  issues: readonly MeasureIssue[],
  remainingTicks: number,
): MeasureValidationStatus {
  if (
    issues.some(
      ({ code }) => code === "invalid-event" || code === "duplicate-id",
    )
  ) {
    return "invalid";
  }
  if (issues.some(({ code }) => code === "overflow")) return "overflow";
  if (issues.some(({ code }) => code === "overlap")) return "overlap";
  return remainingTicks === 0 ? "valid" : "incomplete";
}

export function validateMeasure(
  events: readonly RhythmEvent[],
  timeSignature: TimeSignature,
): MeasureValidation {
  assertValidTimeSignature(timeSignature);

  const issues: MeasureIssue[] = [];
  const seenIds = new Set<string>();
  const sortedEvents = [...events].sort(
    (left, right) =>
      left.startTick - right.startTick || left.id.localeCompare(right.id),
  );

  for (const event of sortedEvents) {
    if (!isValidEvent(event)) {
      issues.push({ code: "invalid-event", eventIds: [event.id] });
    }
    if (seenIds.has(event.id)) {
      issues.push({ code: "duplicate-id", eventIds: [event.id] });
    }
    seenIds.add(event.id);

    if (
      event.startTick + event.durationTicks >
      timeSignature.totalMeasureTicks
    ) {
      issues.push({ code: "overflow", eventIds: [event.id] });
    }
  }

  for (let index = 1; index < sortedEvents.length; index += 1) {
    const previous = sortedEvents[index - 1]!;
    const current = sortedEvents[index]!;
    if (previous.startTick + previous.durationTicks > current.startTick) {
      issues.push({ code: "overlap", eventIds: [previous.id, current.id] });
    }
  }

  const occupiedTicks = events.reduce(
    (total, event) => total + event.durationTicks,
    0,
  );
  const remainingTicks = Math.max(
    0,
    timeSignature.totalMeasureTicks - occupiedTicks,
  );

  return {
    status: statusFromIssues(issues, remainingTicks),
    capacityTicks: timeSignature.totalMeasureTicks,
    occupiedTicks,
    remainingTicks,
    issues,
  };
}

export function calculateRemainingTicks(
  events: readonly RhythmEvent[],
  timeSignature: TimeSignature,
): number {
  return validateMeasure(events, timeSignature).remainingTicks;
}
