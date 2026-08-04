import { describe, expect, it } from "vitest";

import {
  calculateBeatPositions,
  calculateCountLabels,
  calculateMeasureCapacity,
  calculateRemainingTicks,
  createTimeSignature,
  fillRemainingWithRest,
  insertRhythmEvent,
  moveRhythmEvent,
  normalizeRhythmEvents,
  resizeRhythmEvent,
  validateMeasure,
  type RhythmEvent,
} from "./index";

const quarterNotes: readonly RhythmEvent[] = [0, 1, 2, 3].map((index) => ({
  id: `note-${index + 1}`,
  type: "note",
  durationTicks: 240,
  startTick: index * 240,
  accent: index === 0,
  percussionSound: "stick",
}));

describe("measure capacity", () => {
  it("returns 960 ticks for a 4/4 measure", () => {
    expect(calculateMeasureCapacity({ numerator: 4, denominator: 4 })).toBe(
      960,
    );
  });

  it("returns 720 ticks for a 6/8 measure", () => {
    const timeSignature = createTimeSignature(6, 8);

    expect(timeSignature).toEqual({
      numerator: 6,
      denominator: 8,
      ticksPerBeat: 120,
      totalMeasureTicks: 720,
    });
  });

  it("rejects an unsupported denominator", () => {
    expect(() =>
      calculateMeasureCapacity({ numerator: 4, denominator: 3 }),
    ).toThrow("denominator");
  });

  it("rejects a zero numerator", () => {
    expect(() =>
      calculateMeasureCapacity({ numerator: 0, denominator: 4 }),
    ).toThrow("numerator");
  });
});

describe("measure validation", () => {
  it("accepts four quarter notes that fill a 4/4 measure", () => {
    expect(
      validateMeasure(quarterNotes, createTimeSignature(4, 4)),
    ).toMatchObject({
      status: "valid",
      capacityTicks: 960,
      occupiedTicks: 960,
      remainingTicks: 0,
    });
  });

  it("rejects five quarter notes in a 4/4 measure", () => {
    const fifthQuarter: RhythmEvent = {
      id: "note-5",
      type: "note",
      durationTicks: 240,
      startTick: 960,
      accent: false,
      percussionSound: "stick",
    };

    expect(
      validateMeasure(
        [...quarterNotes, fifthQuarter],
        createTimeSignature(4, 4),
      ),
    ).toMatchObject({
      status: "overflow",
      remainingTicks: 0,
    });
  });

  it("calculates the remaining ticks for an incomplete measure", () => {
    expect(
      calculateRemainingTicks(
        quarterNotes.slice(0, 3),
        createTimeSignature(4, 4),
      ),
    ).toBe(240);
  });

  it("accepts a mix of notes and rests that exactly fills the measure", () => {
    const mixed: readonly RhythmEvent[] = [
      quarterNotes[0]!,
      { ...quarterNotes[1]!, type: "rest" },
      { ...quarterNotes[2]!, durationTicks: 480 },
    ];

    expect(validateMeasure(mixed, createTimeSignature(4, 4)).status).toBe(
      "valid",
    );
  });

  it("reports overlapping event intervals", () => {
    const overlapping: RhythmEvent = {
      ...quarterNotes[1]!,
      id: "overlap",
      startTick: 120,
    };

    expect(
      validateMeasure(
        [quarterNotes[0]!, overlapping],
        createTimeSignature(4, 4),
      ).status,
    ).toBe("overlap");
  });
});

describe("rhythm editing", () => {
  it("fills every uncovered interval with deterministic rests", () => {
    const source = [quarterNotes[0]!, quarterNotes[2]!];
    const result = fillRemainingWithRest(source, createTimeSignature(4, 4));

    expect(result.ok).toBe(true);
    if (!result.ok) return;

    expect(result.events).toEqual([
      quarterNotes[0],
      {
        id: "rest-240-240",
        type: "rest",
        durationTicks: 240,
        startTick: 240,
        accent: false,
        percussionSound: "stick",
      },
      quarterNotes[2],
      {
        id: "rest-720-240",
        type: "rest",
        durationTicks: 240,
        startTick: 720,
        accent: false,
        percussionSound: "stick",
      },
    ]);
    expect(
      validateMeasure(result.events, createTimeSignature(4, 4)).status,
    ).toBe("valid");
  });

  it("rejects a move that collides and preserves the original events", () => {
    const source = quarterNotes.slice(0, 2);
    const result = moveRhythmEvent(
      source,
      "note-2",
      120,
      createTimeSignature(4, 4),
    );

    expect(result).toEqual({ ok: false, reason: "overlap", events: source });
    expect(source[1]?.startTick).toBe(240);
  });

  it("inserts a non-overlapping event without mutating the input", () => {
    const source = quarterNotes.slice(0, 1);
    const result = insertRhythmEvent(
      source,
      quarterNotes[1]!,
      createTimeSignature(4, 4),
    );

    expect(result.ok).toBe(true);
    expect(source).toHaveLength(1);
    if (result.ok) expect(result.events).toHaveLength(2);
  });

  it("rejects a resize that extends past measure capacity", () => {
    const result = resizeRhythmEvent(
      [quarterNotes[3]!],
      "note-4",
      480,
      createTimeSignature(4, 4),
    );

    expect(result).toMatchObject({ ok: false, reason: "overflow" });
  });

  it("normalizes by start tick without mutating the input", () => {
    const source = [quarterNotes[2]!, quarterNotes[0]!, quarterNotes[1]!];
    const normalized = normalizeRhythmEvents(source);

    expect(normalized.map(({ id }) => id)).toEqual([
      "note-1",
      "note-2",
      "note-3",
    ]);
    expect(source.map(({ id }) => id)).toEqual(["note-3", "note-1", "note-2"]);
    expect(normalized[0]).not.toBe(source[1]);
  });
});

describe("beat presentation calculations", () => {
  it("returns exact beat positions for 4/4", () => {
    expect(calculateBeatPositions(createTimeSignature(4, 4))).toEqual([
      { beatIndex: 0, startTick: 0, isPrimaryAccent: true },
      { beatIndex: 1, startTick: 240, isPrimaryAccent: false },
      { beatIndex: 2, startTick: 480, isPrimaryAccent: false },
      { beatIndex: 3, startTick: 720, isPrimaryAccent: false },
    ]);
  });

  it("returns numeric count labels without using elapsed time", () => {
    expect(calculateCountLabels(createTimeSignature(6, 8))).toEqual([
      { tick: 0, label: "1" },
      { tick: 120, label: "2" },
      { tick: 240, label: "3" },
      { tick: 360, label: "4" },
      { tick: 480, label: "5" },
      { tick: 600, label: "6" },
    ]);
  });
});
