export type ScoreCropViewModel = {
  readonly imageUri: string;
  readonly status: "ready" | "processing" | "error";
  readonly rotationDegrees: 0 | 90 | 180 | 270;
  readonly message: string | null;
  rotate(): void;
  retry(): void | Promise<void>;
  confirm(): void | Promise<void>;
  cancel(): void;
};

const noOp = () => undefined;

export function createScoreCropPreviewViewModel(
  overrides: Partial<ScoreCropViewModel> = {},
): ScoreCropViewModel {
  return {
    imageUri: "mock://score-measure",
    status: "ready",
    rotationDegrees: 0,
    message: "모서리를 움직여 한 마디만 남겨주세요.",
    rotate: noOp,
    retry: noOp,
    confirm: noOp,
    cancel: noOp,
    ...overrides,
  };
}
