import { describe, expect, it } from "vitest";

import {
  calculateBeatPositions,
  calculateChantSyllables,
  calculateCountLabels,
  calculateMeasureCapacity,
  calculateRemainingTicks,
  chantSyllableInventory,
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

describe("supported meter tick arithmetic", () => {
  it("derives capacity and ticks per beat for every supported meter", () => {
    expect(createTimeSignature(2, 4)).toMatchObject({
      ticksPerBeat: 240,
      totalMeasureTicks: 480,
    });
    expect(createTimeSignature(3, 4)).toMatchObject({
      ticksPerBeat: 240,
      totalMeasureTicks: 720,
    });
    expect(createTimeSignature(4, 4)).toMatchObject({
      ticksPerBeat: 240,
      totalMeasureTicks: 960,
    });
    expect(createTimeSignature(6, 8)).toMatchObject({
      ticksPerBeat: 120,
      totalMeasureTicks: 720,
    });
  });

  it("rejects a fractional or negative numerator", () => {
    expect(() =>
      calculateMeasureCapacity({ numerator: 2.5, denominator: 4 }),
    ).toThrow(RangeError);
    expect(() =>
      calculateMeasureCapacity({ numerator: -4, denominator: 4 }),
    ).toThrow(RangeError);
  });

  it("rejects a time signature whose derived values were tampered with", () => {
    const tampered = { ...createTimeSignature(4, 4), ticksPerBeat: 120 };
    expect(() => calculateBeatPositions(tampered)).toThrow(RangeError);
  });

  it("returns three beat positions for 3/4 with only the downbeat accented", () => {
    expect(calculateBeatPositions(createTimeSignature(3, 4))).toEqual([
      { beatIndex: 0, startTick: 0, isPrimaryAccent: true },
      { beatIndex: 1, startTick: 240, isPrimaryAccent: false },
      { beatIndex: 2, startTick: 480, isPrimaryAccent: false },
    ]);
  });

  it("spaces eighth-note count labels by the 6/8 beat resolution", () => {
    const labels = calculateCountLabels(createTimeSignature(6, 8), 1);
    expect(labels.map(({ tick }) => tick)).toEqual([
      0, 120, 240, 360, 480, 600,
    ]);
    expect(labels.map(({ label }) => label)).toEqual([
      "1",
      "2",
      "3",
      "4",
      "5",
      "6",
    ]);
  });

  it("rejects a subdivision that does not divide the beat exactly", () => {
    expect(() => calculateCountLabels(createTimeSignature(4, 4), 7)).toThrow(
      RangeError,
    );
    expect(() => calculateCountLabels(createTimeSignature(4, 4), 0)).toThrow(
      RangeError,
    );
  });
});

describe("half-open interval boundaries", () => {
  const timeSignature = createTimeSignature(4, 4);

  it("accepts an event that ends exactly on the measure boundary", () => {
    const events: readonly RhythmEvent[] = [
      {
        id: "whole",
        type: "note",
        durationTicks: 960,
        startTick: 0,
        accent: true,
        percussionSound: "stick",
      },
    ];
    expect(validateMeasure(events, timeSignature).status).toBe("valid");
  });

  it("rejects an event that exceeds the boundary by a single tick", () => {
    const events: readonly RhythmEvent[] = [
      {
        id: "too-long",
        type: "note",
        durationTicks: 961,
        startTick: 0,
        accent: true,
        percussionSound: "stick",
      },
    ];
    expect(validateMeasure(events, timeSignature).status).toBe("overflow");
  });

  it("treats a shared boundary between adjacent events as adjacency, not overlap", () => {
    const events: readonly RhythmEvent[] = [
      {
        id: "first",
        type: "note",
        durationTicks: 480,
        startTick: 0,
        accent: true,
        percussionSound: "stick",
      },
      {
        id: "second",
        type: "rest",
        durationTicks: 480,
        startTick: 480,
        accent: false,
        percussionSound: "stick",
      },
    ];
    const validation = validateMeasure(events, timeSignature);
    expect(validation.status).toBe("valid");
    expect(validation.issues).toEqual([]);
  });

  it("fills several scattered gaps in one pass", () => {
    const events: readonly RhythmEvent[] = [
      {
        id: "note-a",
        type: "note",
        durationTicks: 240,
        startTick: 240,
        accent: false,
        percussionSound: "stick",
      },
      {
        id: "note-b",
        type: "note",
        durationTicks: 120,
        startTick: 600,
        accent: false,
        percussionSound: "stick",
      },
    ];

    const result = fillRemainingWithRest(events, timeSignature);
    expect(result.ok).toBe(true);
    if (!result.ok) return;

    expect(calculateRemainingTicks(result.events, timeSignature)).toBe(0);
    expect(validateMeasure(result.events, timeSignature).status).toBe("valid");
    expect(
      result.events.filter(({ type }) => type === "rest"),
    ).not.toHaveLength(0);
  });
});

describe("chant syllables", () => {
  function notes(durations: readonly number[]): readonly RhythmEvent[] {
    let startTick = 0;
    return durations.map((durationTicks, index) => {
      const event: RhythmEvent = {
        id: `note-${index + 1}`,
        type: "note",
        durationTicks,
        startTick,
        accent: index === 0,
        percussionSound: "stick",
      };
      startTick += durationTicks;
      return event;
    });
  }

  const fourFour = createTimeSignature(4, 4);

  it("reads a beat of quarter notes as a one-syllable word", () => {
    expect(
      calculateChantSyllables(notes([240, 240, 240, 240]), fourFour),
    ).toEqual([
      { tick: 0, text: "콩" },
      { tick: 240, text: "콩" },
      { tick: 480, text: "콩" },
      { tick: 720, text: "콩" },
    ]);
  });

  it("reads paired eighth notes as a two-syllable word", () => {
    expect(
      calculateChantSyllables(notes([120, 120, 240, 240, 240]), fourFour),
    ).toEqual([
      { tick: 0, text: "사" },
      { tick: 120, text: "과" },
      { tick: 240, text: "콩" },
      { tick: 480, text: "콩" },
      { tick: 720, text: "콩" },
    ]);
  });

  it("reads a triplet as a three-syllable word", () => {
    const triplet = calculateChantSyllables(
      notes([80, 80, 80, 240, 240, 240]),
      fourFour,
    );

    expect(triplet.slice(0, 3)).toEqual([
      { tick: 0, text: "토" },
      { tick: 80, text: "마" },
      { tick: 160, text: "토" },
    ]);
  });

  it("reads four sixteenths as a four-syllable word", () => {
    const run = calculateChantSyllables(
      notes([60, 60, 60, 60, 240, 240, 240]),
      fourFour,
    );

    expect(run.slice(0, 4)).toEqual([
      { tick: 0, text: "카" },
      { tick: 60, text: "스" },
      { tick: 120, text: "테" },
      { tick: 180, text: "라" },
    ]);
  });

  it("counts by number when asked for the counting style", () => {
    expect(
      calculateChantSyllables(notes([120, 120, 240, 240, 240]), fourFour, {
        style: "counting",
      }),
    ).toEqual([
      { tick: 0, text: "1" },
      { tick: 120, text: "앤" },
      { tick: 240, text: "2" },
      { tick: 480, text: "3" },
      { tick: 720, text: "4" },
    ]);
  });

  it("spells a sixteenth run as 1 이 앤 아", () => {
    const run = calculateChantSyllables(
      notes([60, 60, 60, 60, 240, 240, 240]),
      fourFour,
      { style: "counting" },
    );

    expect(run.slice(0, 4)).toEqual([
      { tick: 0, text: "1" },
      { tick: 60, text: "이" },
      { tick: 120, text: "앤" },
      { tick: 180, text: "아" },
    ]);
  });

  it("stays silent on rests instead of naming them", () => {
    const events: readonly RhythmEvent[] = [
      { ...notes([240])[0]!, id: "note-1" },
      {
        id: "rest-1",
        type: "rest",
        durationTicks: 240,
        startTick: 240,
        accent: false,
        percussionSound: "stick",
      },
    ];

    expect(calculateChantSyllables(events, fourFour)).toEqual([
      { tick: 0, text: "콩" },
    ]);
  });

  it("falls back to counting when a beat holds an unnamed pattern", () => {
    // A dotted eighth plus a sixteenth has no everyday word in the set.
    expect(
      calculateChantSyllables(notes([180, 60, 240, 240, 240]), fourFour).slice(
        0,
        2,
      ),
    ).toEqual([
      { tick: 0, text: "1" },
      { tick: 180, text: "아" },
    ]);
  });
});

describe("chant recording inventory", () => {
  it("lists every syllable the player has to record, once each", () => {
    const inventory = chantSyllableInventory();

    // "토마토" repeats 토, and the counting numbers cover a 4/4 measure.
    expect(inventory).toEqual([
      "콩",
      "사",
      "과",
      "토",
      "마",
      "카",
      "스",
      "테",
      "라",
      "1",
      "2",
      "3",
      "4",
      "이",
      "앤",
      "아",
      "티",
      "타",
    ]);
  });

  it("follows a replaced vocabulary instead of the built-in words", () => {
    expect(
      chantSyllableInventory({
        words: [
          {
            id: "custom",
            word: "딸기",
            syllables: ["딸", "기"],
            durationsTicks: [120, 120],
          },
        ],
        beatsPerMeasure: 2,
      }),
    ).toEqual(["딸", "기", "1", "2", "이", "앤", "아", "티", "타"]);
  });
});
