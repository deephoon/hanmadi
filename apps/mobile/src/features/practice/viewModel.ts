export type PracticeCardSummary = {
  readonly id: string;
  readonly title: string;
  readonly bpm: number;
  readonly meterLabel: string;
};

export type PracticeHomeViewModel = {
  readonly status: "loading" | "empty" | "ready" | "error";
  readonly message: string | null;
  readonly recentCards: readonly PracticeCardSummary[];
  startCapture(): void;
  openLibrary(): void;
  openSettings(): void;
  openCard(cardId: string): void;
};

const noOp = () => undefined;

export function createPracticeHomePreviewViewModel(
  overrides: Partial<PracticeHomeViewModel> = {},
): PracticeHomeViewModel {
  return {
    status: "ready",
    message: null,
    recentCards: [
      { id: "preview-card", title: "첫 마디", bpm: 80, meterLabel: "4/4" },
    ],
    startCapture: noOp,
    openLibrary: noOp,
    openSettings: noOp,
    openCard: noOp,
    ...overrides,
  };
}
