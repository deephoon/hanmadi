export type TunerViewModel = {
  readonly status:
    | "idle"
    | "preparing"
    | "listening-no-input"
    | "listening-unstable"
    | "listening-stable"
    | "denied"
    | "interrupted"
    | "error";
  readonly noteName: string | null;
  readonly frequencyHz: number | null;
  readonly cents: number | null;
  readonly isPermissionBlocked: boolean;
  readonly message: string;
  start(): void | Promise<void>;
  stop(): void;
};

const noOp = () => undefined;

export function createTunerPreviewViewModel(
  overrides: Partial<TunerViewModel> = {},
): TunerViewModel {
  return {
    status: "listening-no-input",
    noteName: null,
    frequencyHz: null,
    cents: null,
    isPermissionBlocked: false,
    message: "악기 소리를 내주세요.",
    start: noOp,
    stop: noOp,
    ...overrides,
  };
}
