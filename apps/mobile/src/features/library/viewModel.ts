import type { PracticeCardSummary } from "../practice/viewModel";

export type MeasureLibraryViewModel = {
  readonly status: "loading" | "empty" | "ready" | "error";
  readonly cards: readonly PracticeCardSummary[];
  readonly message: string | null;
  openCard(cardId: string): void;
  deleteCard(cardId: string): void;
  retry(): void;
};

const noOp = () => undefined;

export function createMeasureLibraryPreviewViewModel(
  overrides: Partial<MeasureLibraryViewModel> = {},
): MeasureLibraryViewModel {
  return {
    status: "ready",
    cards: [
      { id: "preview-card", title: "첫 마디", bpm: 80, meterLabel: "4/4" },
    ],
    message: null,
    openCard: noOp,
    deleteCard: noOp,
    retry: noOp,
    ...overrides,
  };
}
