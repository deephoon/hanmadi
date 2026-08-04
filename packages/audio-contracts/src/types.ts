export type NativeCountMode = "number" | "rhythm" | "both" | "click";

export type MetronomeConfig = {
  readonly bpm: number;
  readonly numerator: number;
  readonly denominator: number;
  readonly subdivision: number;
  readonly accents: readonly number[];
  readonly countMode: NativeCountMode;
  readonly soundId: string;
};

export type PlaybackStatus =
  | "unprepared"
  | "ready"
  | "playing"
  | "paused"
  | "stopped"
  | "suspended"
  | "error";

export type SuspensionReason = "background" | "interruption" | "route-change";

export type PlaybackState = {
  readonly status: PlaybackStatus;
  readonly bpm?: number;
  readonly lastBeatSequence?: number;
  readonly suspensionReason?: SuspensionReason;
  readonly errorCode?: string;
};

export type BeatEvent = {
  readonly sequence: number;
  readonly beatIndex: number;
  readonly subdivisionIndex: number;
  readonly nativeTimestampSeconds: number;
  readonly samplePosition: number;
};

export type BeatListener = (event: BeatEvent) => void;

export type TunerConfig = {
  readonly referenceA4Hz: number;
  readonly minimumFrequencyHz: number;
  readonly maximumFrequencyHz: number;
};

export type PitchSample = {
  readonly frequencyHz: number;
  readonly noteName: string;
  readonly cents: number;
  readonly confidence: number;
  readonly inputLevel: number;
  readonly nativeTimestampSeconds: number;
};

export type PitchListener = (sample: PitchSample) => void;

export type Subscription = {
  remove(): void;
};

export type InterruptionPhase = "began" | "ended";

export type TunerAnalysisState =
  | {
      readonly status:
        "unprepared" | "ready" | "stopped" | "listening-no-input";
    }
  | {
      readonly status: "listening-unstable" | "listening-stable";
      readonly sample: PitchSample;
    }
  | { readonly status: "interrupted" }
  | { readonly status: "error"; readonly errorCode: string };

export type AudioContractErrorCode =
  "invalid-config" | "invalid-state" | "not-prepared";

export class AudioContractError extends Error {
  readonly code: AudioContractErrorCode;

  constructor(code: AudioContractErrorCode, message: string) {
    super(message);
    this.name = "AudioContractError";
    this.code = code;
  }
}

export function assertValidBpm(bpm: number): void {
  if (!Number.isFinite(bpm) || bpm < 30 || bpm > 300) {
    throw new AudioContractError(
      "invalid-config",
      "BPM must be between 30 and 300",
    );
  }
}

export function assertValidReferenceFrequency(hz: number): void {
  if (!Number.isFinite(hz) || hz < 400 || hz > 480) {
    throw new AudioContractError(
      "invalid-config",
      "Reference A4 frequency must be between 400 and 480 Hz",
    );
  }
}

export function assertValidMetronomeConfig(config: MetronomeConfig): void {
  assertValidBpm(config.bpm);
  if (!Number.isInteger(config.numerator) || config.numerator <= 0) {
    throw new AudioContractError(
      "invalid-config",
      "Numerator must be a positive integer",
    );
  }
  if (![2, 4, 8, 16].includes(config.denominator)) {
    throw new AudioContractError(
      "invalid-config",
      "Denominator is unsupported",
    );
  }
  if (!Number.isInteger(config.subdivision) || config.subdivision <= 0) {
    throw new AudioContractError(
      "invalid-config",
      "Subdivision must be a positive integer",
    );
  }
  if (config.accents.length !== config.numerator * config.subdivision) {
    throw new AudioContractError(
      "invalid-config",
      "Accent pattern length does not match meter",
    );
  }
  if (config.soundId.trim().length === 0) {
    throw new AudioContractError("invalid-config", "Sound id is required");
  }
}

export function assertValidTunerConfig(config: TunerConfig): void {
  assertValidReferenceFrequency(config.referenceA4Hz);
  if (
    !Number.isFinite(config.minimumFrequencyHz) ||
    !Number.isFinite(config.maximumFrequencyHz) ||
    config.minimumFrequencyHz <= 0 ||
    config.maximumFrequencyHz <= config.minimumFrequencyHz
  ) {
    throw new AudioContractError(
      "invalid-config",
      "Tuner frequency range is invalid",
    );
  }
}
