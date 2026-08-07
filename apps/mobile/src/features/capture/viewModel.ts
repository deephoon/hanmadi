export type ScoreCaptureViewModel = {
  readonly status:
    "idle" | "capturing" | "permission-denied" | "permission-blocked" | "error";
  readonly message: string | null;
  capture(): void | Promise<void>;
  chooseFromLibrary(): void | Promise<void>;
  openSettings(): void;
  cancel(): void;
};

const noOp = () => undefined;

export function createScoreCapturePreviewViewModel(
  overrides: Partial<ScoreCaptureViewModel> = {},
): ScoreCaptureViewModel {
  return {
    status: "idle",
    message: null,
    capture: noOp,
    chooseFromLibrary: noOp,
    openSettings: noOp,
    cancel: noOp,
    ...overrides,
  };
}
