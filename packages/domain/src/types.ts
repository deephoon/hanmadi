export const WHOLE_NOTE_TICKS = 960 as const;
/**
 * 960 ticks to the whole note so a dot (half again) and a triplet (a third)
 * both land on whole numbers: a quarter is 240, its triplet eighth is 80.
 */
export const RHYTHM_DURATIONS = {
  whole: WHOLE_NOTE_TICKS,
  dottedHalf: 720,
  half: 480,
  dottedQuarter: 360,
  quarter: 240,
  dottedEighth: 180,
  eighth: 120,
  tripletEighth: 80,
  sixteenth: 60,
} as const;
export const SUPPORTED_DENOMINATORS = [2, 4, 8, 16] as const;

export type TimeSignatureDenominator = (typeof SUPPORTED_DENOMINATORS)[number];
/** "chant" speaks the rhythm in words; the rest keep the older behaviours. */
export type CountMode = "number" | "rhythm" | "both" | "click" | "chant";
export type InstrumentMode = "melodic" | "percussion";
export type RhythmEventType = "note" | "rest";
export type PercussionSound =
  "stick" | "clap" | "cowbell" | "kick" | "woodblock";

export type TimeSignatureInput = {
  readonly numerator: number;
  readonly denominator: number;
};

export type TimeSignature = {
  readonly numerator: number;
  readonly denominator: TimeSignatureDenominator;
  readonly ticksPerBeat: number;
  readonly totalMeasureTicks: number;
};

export type RhythmEvent = {
  readonly id: string;
  readonly type: RhythmEventType;
  readonly durationTicks: number;
  readonly startTick: number;
  readonly accent: boolean;
  readonly percussionSound: PercussionSound;
  readonly voiceSyllable?: string;
};

export type PracticeSettings = {
  readonly countInBars: number;
  readonly repeatCount: number;
  readonly voiceCountEnabled: boolean;
  readonly rhythmVoiceEnabled: boolean;
  readonly clickEnabled: boolean;
  readonly percussionEnabled: boolean;
  readonly startBpm: number;
  readonly targetBpm: number;
  readonly bpmStep: number;
};

export type MeasureCard = {
  readonly id: string;
  readonly title: string;
  readonly croppedImageUri: string;
  readonly bpm: number;
  readonly timeSignature: TimeSignature;
  readonly countMode: CountMode;
  readonly rhythmEvents: readonly RhythmEvent[];
  readonly instrumentMode: InstrumentMode;
  readonly practiceSettings: PracticeSettings;
  readonly createdAt: string;
  readonly updatedAt: string;
};

export type TuningProfile = {
  readonly id: string;
  readonly name: string;
  readonly referenceA4Hz: number;
  readonly targetNotes: readonly string[];
  readonly instrumentType: string;
};

export type MeasureValidationStatus =
  "valid" | "incomplete" | "overflow" | "overlap" | "invalid";

export type MeasureIssueCode =
  "duplicate-id" | "invalid-event" | "overflow" | "overlap";

export type MeasureIssue = {
  readonly code: MeasureIssueCode;
  readonly eventIds: readonly string[];
};

export type MeasureValidation = {
  readonly status: MeasureValidationStatus;
  readonly capacityTicks: number;
  readonly occupiedTicks: number;
  readonly remainingTicks: number;
  readonly issues: readonly MeasureIssue[];
};

export type RhythmEditFailureReason =
  "invalid" | "not-found" | "overflow" | "overlap";

export type RhythmEditResult =
  | { readonly ok: true; readonly events: readonly RhythmEvent[] }
  | {
      readonly ok: false;
      readonly reason: RhythmEditFailureReason;
      readonly events: readonly RhythmEvent[];
    };

export type BeatPosition = {
  readonly beatIndex: number;
  readonly startTick: number;
  readonly isPrimaryAccent: boolean;
};

export type CountLabel = {
  readonly tick: number;
  readonly label: string;
};

/** "word" says 토마토; "counting" says 1 티 타. */
export type ChantStyle = "word" | "counting";

export type ChantWord = {
  readonly id: string;
  readonly word: string;
  readonly syllables: readonly string[];
  /** One duration per syllable; together they fill exactly one beat. */
  readonly durationsTicks: readonly number[];
};

export type ChantSyllable = {
  readonly tick: number;
  readonly text: string;
};

export type ChantOptions = {
  readonly style?: ChantStyle;
  /** Swap the vocabulary without touching the grouping rules. */
  readonly words?: readonly ChantWord[];
};
