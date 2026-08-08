import { assertValidTimeSignature } from "./timeSignature";
import {
  RHYTHM_DURATIONS,
  type ChantOptions,
  type ChantSyllable,
  type ChantWord,
  type RhythmEvent,
  type TimeSignature,
} from "./types";

/**
 * Everyday words whose syllables fall on the notes of one beat. Saying
 * "토마토" is easier for a learner than counting "1 티 타", which is why the
 * memo asks for the counting to be spoken in plain words.
 */
export const CHANT_WORDS: readonly ChantWord[] = [
  {
    id: "quarter",
    word: "콩",
    syllables: ["콩"],
    durationsTicks: [RHYTHM_DURATIONS.quarter],
  },
  {
    id: "eighth-pair",
    word: "사과",
    syllables: ["사", "과"],
    durationsTicks: [RHYTHM_DURATIONS.eighth, RHYTHM_DURATIONS.eighth],
  },
  {
    id: "triplet",
    word: "토마토",
    syllables: ["토", "마", "토"],
    durationsTicks: [
      RHYTHM_DURATIONS.tripletEighth,
      RHYTHM_DURATIONS.tripletEighth,
      RHYTHM_DURATIONS.tripletEighth,
    ],
  },
  {
    id: "sixteenth-run",
    word: "카스테라",
    syllables: ["카", "스", "테", "라"],
    durationsTicks: [
      RHYTHM_DURATIONS.sixteenth,
      RHYTHM_DURATIONS.sixteenth,
      RHYTHM_DURATIONS.sixteenth,
      RHYTHM_DURATIONS.sixteenth,
    ],
  },
];

/** Offbeat names in the order the practice sheet writes them. */
const OFFBEAT_SYLLABLES = ["이", "앤", "아", "티", "타"] as const;

/**
 * Every syllable the player has to record before the metronome can speak,
 * listed once each in the order they are worth recording: the words first,
 * then the beat numbers and their offbeats.
 */
export function chantSyllableInventory(
  options: {
    readonly words?: readonly ChantWord[];
    readonly beatsPerMeasure?: number;
  } = {},
): readonly string[] {
  const words = options.words ?? CHANT_WORDS;
  const beatsPerMeasure = options.beatsPerMeasure ?? 4;

  const beatNumbers = Array.from({ length: beatsPerMeasure }, (_, index) =>
    String(index + 1),
  );

  return [
    ...new Set([
      ...words.flatMap((word) => word.syllables),
      ...beatNumbers,
      ...OFFBEAT_SYLLABLES,
    ]),
  ];
}

function matchesPattern(
  durations: readonly number[],
  pattern: readonly number[],
): boolean {
  return (
    durations.length === pattern.length &&
    durations.every((duration, index) => duration === pattern[index])
  );
}

/**
 * The written counting from the practice sheet: eighths are "1 앤", triplets
 * are "1 티 타", sixteenths are "1 이 앤 아". Naming by where the note sits in
 * the beat rather than by how many notes share it keeps mixed patterns right —
 * a dotted eighth followed by a sixteenth lands on "아", not "앤". Comparing
 * with multiplication keeps the fractions exact in any meter.
 */
function countingSyllable(
  offsetInBeat: number,
  beatIndex: number,
  ticksPerBeat: number,
): string {
  if (offsetInBeat === 0) return String(beatIndex + 1);
  if (offsetInBeat * 4 === ticksPerBeat) return "이";
  if (offsetInBeat * 3 === ticksPerBeat) return "티";
  if (offsetInBeat * 2 === ticksPerBeat) return "앤";
  if (offsetInBeat * 3 === ticksPerBeat * 2) return "타";
  if (offsetInBeat * 4 === ticksPerBeat * 3) return "아";
  return "앤";
}

/**
 * Splits the measure into beats so each beat can be named as a whole. A note
 * is counted in the beat it starts in; one that spills over keeps its own
 * syllable and the remainder stays silent.
 */
function groupByBeat(
  events: readonly RhythmEvent[],
  timeSignature: TimeSignature,
): readonly (readonly RhythmEvent[])[] {
  const beats: RhythmEvent[][] = Array.from(
    { length: timeSignature.numerator },
    () => [],
  );

  for (const event of events) {
    if (event.type !== "note") continue;

    const beatIndex = Math.floor(event.startTick / timeSignature.ticksPerBeat);
    beats[beatIndex]?.push(event);
  }

  return beats.map((beat) =>
    [...beat].sort((left, right) => left.startTick - right.startTick),
  );
}

/**
 * Names every note in the measure so the metronome can speak the rhythm.
 * Rests produce nothing — silence is the point of a rest.
 */
export function calculateChantSyllables(
  events: readonly RhythmEvent[],
  timeSignature: TimeSignature,
  options: ChantOptions = {},
): readonly ChantSyllable[] {
  assertValidTimeSignature(timeSignature);

  const style = options.style ?? "word";
  const words = options.words ?? CHANT_WORDS;
  const syllables: ChantSyllable[] = [];

  groupByBeat(events, timeSignature).forEach((beat, beatIndex) => {
    if (beat.length === 0) return;

    const durations = beat.map((event) => event.durationTicks);
    const match =
      style === "word"
        ? words.find((candidate) =>
            matchesPattern(durations, candidate.durationsTicks),
          )
        : undefined;

    beat.forEach((event, position) => {
      const text =
        match?.syllables[position] ??
        countingSyllable(
          event.startTick - beatIndex * timeSignature.ticksPerBeat,
          beatIndex,
          timeSignature.ticksPerBeat,
        );
      syllables.push({ tick: event.startTick, text });
    });
  });

  return syllables;
}
