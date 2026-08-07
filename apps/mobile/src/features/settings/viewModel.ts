export type SettingsViewModel = {
  readonly defaultBpm: number;
  readonly referenceA4Hz: number;
  readonly keepScreenAwake: boolean;
  readonly message: string | null;
  decrementDefaultBpm(): void;
  incrementDefaultBpm(): void;
  decrementReference(): void;
  incrementReference(): void;
  toggleKeepScreenAwake(): void | Promise<void>;
};

const noOp = () => undefined;

export function createSettingsPreviewViewModel(
  overrides: Partial<SettingsViewModel> = {},
): SettingsViewModel {
  return {
    defaultBpm: 80,
    referenceA4Hz: 440,
    keepScreenAwake: false,
    message: "설정은 이 기기에만 저장됩니다.",
    decrementDefaultBpm: noOp,
    incrementDefaultBpm: noOp,
    decrementReference: noOp,
    incrementReference: noOp,
    toggleKeepScreenAwake: noOp,
    ...overrides,
  };
}
