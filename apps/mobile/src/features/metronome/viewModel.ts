export type MetronomeViewModel = {
  readonly bpm: number;
  readonly meterLabel: string;
  /** Derived from the domain time signature so the screen never hardcodes a meter. */
  readonly beatCount: number;
  readonly accentIndices: readonly number[];
  readonly status:
    "idle" | "preparing" | "playing" | "paused" | "suspended" | "error";
  readonly currentBeatIndex: number | null;
  readonly message: string | null;
  decrementBpm(): void;
  incrementBpm(): void;
  togglePlayback(): void;
  retry(): void;
};

const noOp = () => undefined;

export function createMetronomePreviewViewModel(
  overrides: Partial<MetronomeViewModel> = {},
): MetronomeViewModel {
  return {
    bpm: 80,
    meterLabel: "4/4",
    beatCount: 4,
    accentIndices: [0],
    status: "idle",
    currentBeatIndex: null,
    message: null,
    decrementBpm: noOp,
    incrementBpm: noOp,
    togglePlayback: noOp,
    retry: noOp,
    ...overrides,
  };
}
