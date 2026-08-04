import type {
  MeasureValidationStatus,
  RhythmEditFailureReason,
  RhythmEditResult,
  RhythmEvent,
  TimeSignature,
} from "./types";
import { validateMeasure } from "./validation";

const STANDARD_REST_TICKS = [960, 480, 240, 120, 60] as const;

export function normalizeRhythmEvents(
  events: readonly RhythmEvent[],
): readonly RhythmEvent[] {
  return events
    .map((event) => ({ ...event }))
    .sort(
      (left, right) =>
        left.startTick - right.startTick || left.id.localeCompare(right.id),
    );
}

function failureReasonFromStatus(
  status: MeasureValidationStatus,
): RhythmEditFailureReason {
  if (status === "overflow") return "overflow";
  if (status === "overlap") return "overlap";
  return "invalid";
}

function acceptCandidate(
  original: readonly RhythmEvent[],
  candidate: readonly RhythmEvent[],
  timeSignature: TimeSignature,
): RhythmEditResult {
  const validation = validateMeasure(candidate, timeSignature);
  if (validation.status === "valid" || validation.status === "incomplete") {
    return { ok: true, events: normalizeRhythmEvents(candidate) };
  }
  return {
    ok: false,
    reason: failureReasonFromStatus(validation.status),
    events: original,
  };
}

export function insertRhythmEvent(
  events: readonly RhythmEvent[],
  event: RhythmEvent,
  timeSignature: TimeSignature,
): RhythmEditResult {
  return acceptCandidate(events, [...events, event], timeSignature);
}

export function moveRhythmEvent(
  events: readonly RhythmEvent[],
  eventId: string,
  startTick: number,
  timeSignature: TimeSignature,
): RhythmEditResult {
  if (!events.some(({ id }) => id === eventId)) {
    return { ok: false, reason: "not-found", events };
  }

  const candidate = events.map((event) =>
    event.id === eventId ? { ...event, startTick } : event,
  );
  return acceptCandidate(events, candidate, timeSignature);
}

export function resizeRhythmEvent(
  events: readonly RhythmEvent[],
  eventId: string,
  durationTicks: number,
  timeSignature: TimeSignature,
): RhythmEditResult {
  if (!events.some(({ id }) => id === eventId)) {
    return { ok: false, reason: "not-found", events };
  }

  const candidate = events.map((event) =>
    event.id === eventId ? { ...event, durationTicks } : event,
  );
  return acceptCandidate(events, candidate, timeSignature);
}

function createUniqueRestId(
  existingIds: ReadonlySet<string>,
  startTick: number,
  durationTicks: number,
): string {
  const baseId = `rest-${startTick}-${durationTicks}`;
  if (!existingIds.has(baseId)) return baseId;

  let suffix = 1;
  while (existingIds.has(`${baseId}-${suffix}`)) suffix += 1;
  return `${baseId}-${suffix}`;
}

function createRestsForGap(
  startTick: number,
  gapTicks: number,
  existingIds: Set<string>,
): RhythmEvent[] {
  const rests: RhythmEvent[] = [];
  let cursor = startTick;
  let remaining = gapTicks;

  while (remaining > 0) {
    const standardDuration = STANDARD_REST_TICKS.find(
      (duration) => duration <= remaining,
    );
    const durationTicks = standardDuration ?? remaining;
    const id = createUniqueRestId(existingIds, cursor, durationTicks);
    existingIds.add(id);
    rests.push({
      id,
      type: "rest",
      durationTicks,
      startTick: cursor,
      accent: false,
      percussionSound: "stick",
    });
    cursor += durationTicks;
    remaining -= durationTicks;
  }

  return rests;
}

export function fillRemainingWithRest(
  events: readonly RhythmEvent[],
  timeSignature: TimeSignature,
): RhythmEditResult {
  const sourceValidation = validateMeasure(events, timeSignature);
  if (
    sourceValidation.status !== "valid" &&
    sourceValidation.status !== "incomplete"
  ) {
    return {
      ok: false,
      reason: failureReasonFromStatus(sourceValidation.status),
      events,
    };
  }

  if (sourceValidation.status === "valid") {
    return { ok: true, events: normalizeRhythmEvents(events) };
  }

  const sortedEvents = normalizeRhythmEvents(events);
  const existingIds = new Set(events.map(({ id }) => id));
  const rests: RhythmEvent[] = [];
  let cursor = 0;

  for (const event of sortedEvents) {
    if (event.startTick > cursor) {
      rests.push(
        ...createRestsForGap(cursor, event.startTick - cursor, existingIds),
      );
    }
    cursor = event.startTick + event.durationTicks;
  }

  if (cursor < timeSignature.totalMeasureTicks) {
    rests.push(
      ...createRestsForGap(
        cursor,
        timeSignature.totalMeasureTicks - cursor,
        existingIds,
      ),
    );
  }

  return acceptCandidate(events, [...events, ...rests], timeSignature);
}
