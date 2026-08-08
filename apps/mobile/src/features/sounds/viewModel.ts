export type SoundListItem = {
  readonly id: string;
  readonly name: string;
  readonly kind: "builtin" | "recorded";
  readonly isSelected: boolean;
  readonly durationMs?: number;
  readonly trimStartMs?: number;
};

export type SoundLibraryStatus =
  "loading" | "ready" | "recording" | "saving" | "error";

export type SoundLibraryViewModel = {
  readonly status: SoundLibraryStatus;
  readonly sounds: readonly SoundListItem[];
  readonly message: string | null;
  readonly isRecordingSupported: boolean;
  /** Seconds captured so far; 0 unless a recording is running. */
  readonly recordingSeconds: number;
  select(soundId: string): void | Promise<void>;
  startRecording(): void | Promise<void>;
  stopRecording(): void | Promise<void>;
  cancelRecording(): void | Promise<void>;
  preview(soundId: string): void | Promise<void>;
  updateTrim(
    soundId: string,
    trimStartMs?: number,
    trimEndMs?: number,
  ): void | Promise<void>;
  remove(soundId: string): void | Promise<void>;
};

const noOp = () => undefined;

export function createSoundLibraryPreviewViewModel(
  overrides: Partial<SoundLibraryViewModel> = {},
): SoundLibraryViewModel {
  return {
    status: "ready",
    sounds: [
      {
        id: "builtin.click",
        name: "기본 클릭",
        kind: "builtin",
        isSelected: true,
      },
    ],
    message: null,
    isRecordingSupported: true,
    recordingSeconds: 0,
    select: noOp,
    startRecording: noOp,
    stopRecording: noOp,
    cancelRecording: noOp,
    preview: noOp,
    updateTrim: noOp,
    remove: noOp,
    ...overrides,
  };
}
