export type ChantSyllableItem = {
  readonly syllable: string;
  readonly isRecorded: boolean;
  readonly durationMs?: number;
  readonly trimStartMs?: number;
};

export type ChantLibraryStatus =
  "loading" | "ready" | "recording" | "saving" | "error";

export type ChantLibraryViewModel = {
  readonly status: ChantLibraryStatus;
  readonly syllables: readonly ChantSyllableItem[];
  /** Which syllable is being said right now, if any. */
  readonly recordingSyllable: string | null;
  readonly message: string | null;
  /** Seconds captured so far; 0 unless a recording is running. */
  readonly recordingSeconds: number;
  startRecording(syllable: string): void | Promise<void>;
  stopRecording(): void | Promise<void>;
  cancelRecording(): void | Promise<void>;
  preview(syllable: string): void | Promise<void>;
  updateTrim(syllable: string, trimStartMs?: number): void | Promise<void>;
  remove(syllable: string): void | Promise<void>;
};

const noOp = () => undefined;

export function createChantLibraryPreviewViewModel(
  overrides: Partial<ChantLibraryViewModel> = {},
): ChantLibraryViewModel {
  return {
    status: "ready",
    syllables: [
      { syllable: "콩", isRecorded: false },
      { syllable: "사", isRecorded: false },
    ],
    recordingSyllable: null,
    message: null,
    recordingSeconds: 0,
    startRecording: noOp,
    stopRecording: noOp,
    cancelRecording: noOp,
    preview: noOp,
    updateTrim: noOp,
    remove: noOp,
    ...overrides,
  };
}
