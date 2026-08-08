/** Meters the metronome offers. Each maps to a domain `TimeSignature`. */
export const METER_OPTIONS = ["2/4", "3/4", "4/4", "6/8"] as const;

export type MeterOption = (typeof METER_OPTIONS)[number];

export const SUBDIVISION_OPTIONS = ["1", "2", "3", "4"] as const;

export type SubdivisionOption = (typeof SUBDIVISION_OPTIONS)[number];

export type MetronomeViewModel = {
  readonly bpm: number;
  readonly meterLabel: MeterOption;
  /** Derived from the domain time signature so the screen never hardcodes a meter. */
  readonly beatCount: number;
  readonly accentIndices: readonly number[];
  readonly subdivision: SubdivisionOption;
  readonly soundName: string;
  readonly status:
    "idle" | "preparing" | "playing" | "paused" | "suspended" | "error";
  readonly currentBeatIndex: number | null;
  readonly message: string | null;
  decrementBpm(): void;
  incrementBpm(): void;
  nudgeBpm(delta: number): void;
  selectMeter(meter: MeterOption): void;
  selectSubdivision(subdivision: SubdivisionOption): void;
  tapTempo(): void;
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
    subdivision: "1",
    soundName: "기본 클릭",
    status: "idle",
    currentBeatIndex: null,
    message: null,
    decrementBpm: noOp,
    incrementBpm: noOp,
    nudgeBpm: noOp,
    selectMeter: noOp,
    selectSubdivision: noOp,
    tapTempo: noOp,
    togglePlayback: noOp,
    retry: noOp,
    ...overrides,
  };
}
