import type { RhythmTokenModel } from "@hanmadi/design-tokens";

export type RhythmEditorViewModel = {
  readonly croppedImageUri: string;
  readonly meterLabel: string;
  readonly capacityTicks: number;
  readonly remainingTicks: number;
  readonly status: "valid" | "incomplete" | "overflow" | "overlap" | "error";
  readonly statusMessage: string;
  readonly tokens: readonly RhythmTokenModel[];
  fillRemainingWithRest(): void;
  addQuarterNote(): void;
  preview(): void;
};

const noOp = () => undefined;

export function createRhythmEditorPreviewViewModel(
  overrides: Partial<RhythmEditorViewModel> = {},
): RhythmEditorViewModel {
  return {
    croppedImageUri: "mock://cropped-measure",
    meterLabel: "4/4",
    capacityTicks: 960,
    remainingTicks: 240,
    status: "incomplete",
    statusMessage: "한 박이 비어 있습니다.",
    tokens: [
      {
        id: "preview-note",
        type: "note",
        durationTicks: 240,
        startTick: 0,
        label: "4분음표",
        isAccent: true,
      },
    ],
    fillRemainingWithRest: noOp,
    addQuarterNote: noOp,
    preview: noOp,
    ...overrides,
  };
}
