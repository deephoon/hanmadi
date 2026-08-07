export type PracticePlayerViewModel = {
  readonly title: string;
  readonly bpm: number;
  readonly meterLabel: string;
  readonly beatCount: number;
  readonly accentIndices: readonly number[];
  readonly status:
    "idle" | "preparing" | "playing" | "paused" | "suspended" | "error";
  readonly isPlaying: boolean;
  readonly currentBeatIndex: number | null;
  readonly message: string | null;
  togglePlayback(): void;
  retry(): void;
};

const noOp = () => undefined;

export function createPracticePlayerPreviewViewModel(
  overrides: Partial<PracticePlayerViewModel> = {},
): PracticePlayerViewModel {
  return {
    title: "첫 마디",
    bpm: 80,
    meterLabel: "4/4",
    beatCount: 4,
    accentIndices: [0],
    status: "idle",
    isPlaying: false,
    currentBeatIndex: null,
    message: "Native mock preview",
    togglePlayback: noOp,
    retry: noOp,
    ...overrides,
  };
}
