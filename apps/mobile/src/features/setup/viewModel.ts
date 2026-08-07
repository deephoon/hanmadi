import type { CountMode } from "@hanmadi/domain";

export type MeasureSetupViewModel = {
  readonly title: string;
  readonly bpm: number;
  readonly meterLabel: string;
  readonly countMode: CountMode;
  readonly errorMessage: string | null;
  decrementBpm(): void;
  incrementBpm(): void;
  selectTimeSignature(numerator: number, denominator: number): void;
  selectCountMode(mode: CountMode): void;
  continueToEditor(): void;
};

const noOp = () => undefined;

export function createMeasureSetupPreviewViewModel(
  overrides: Partial<MeasureSetupViewModel> = {},
): MeasureSetupViewModel {
  return {
    title: "새 마디",
    bpm: 80,
    meterLabel: "4/4",
    countMode: "number",
    errorMessage: null,
    decrementBpm: noOp,
    incrementBpm: noOp,
    selectTimeSignature: noOp,
    selectCountMode: noOp,
    continueToEditor: noOp,
    ...overrides,
  };
}
