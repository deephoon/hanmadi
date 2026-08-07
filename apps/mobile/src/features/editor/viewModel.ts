import type { RhythmTokenModel } from "@hanmadi/design-tokens";
import type { RhythmEventType } from "@hanmadi/domain";

export type RhythmEditorViewModel = {
  readonly croppedImageUri: string;
  readonly meterLabel: string;
  readonly capacityTicks: number;
  readonly ticksPerBeat: number;
  readonly remainingTicks: number;
  readonly status: "valid" | "incomplete" | "overflow" | "overlap" | "error";
  readonly statusMessage: string;
  readonly tokens: readonly RhythmTokenModel[];
  readonly selectedTokenId: string | null;
  readonly isSaving: boolean;
  fillRemainingWithRest(): void;
  addQuarterNote(): void;
  selectEmptyTick(startTick: number): void;
  selectToken(id: string): void;
  insertSelected(type: RhythmEventType, durationTicks: number): void;
  moveToken(id: string, startTick: number): void;
  deleteSelected(): void;
  undo(): void;
  redo(): void;
  save(): void | Promise<void>;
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
    ticksPerBeat: 240,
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
    selectedTokenId: null,
    isSaving: false,
    fillRemainingWithRest: noOp,
    addQuarterNote: noOp,
    selectEmptyTick: noOp,
    selectToken: noOp,
    insertSelected: noOp,
    moveToken: noOp,
    deleteSelected: noOp,
    undo: noOp,
    redo: noOp,
    save: noOp,
    preview: noOp,
    ...overrides,
  };
}
