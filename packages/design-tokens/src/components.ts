import type { ReactNode } from "react";

export type ComponentTestProps = {
  readonly testID?: string;
};

export type AppButtonProps = ComponentTestProps & {
  readonly label: string;
  readonly accessibilityHint?: string;
  readonly intent: "primary" | "secondary" | "destructive" | "quiet";
  readonly size: "small" | "medium" | "large";
  readonly isDisabled: boolean;
  readonly isLoading: boolean;
  readonly leadingIconName?: string;
  readonly onPress: () => void;
};

export type IconButtonProps = ComponentTestProps & {
  readonly iconName: string;
  readonly accessibilityLabel: string;
  readonly accessibilityHint?: string;
  readonly intent: "default" | "destructive";
  readonly size: "small" | "medium" | "large";
  readonly isDisabled: boolean;
  readonly onPress: () => void;
};

export type BottomNavigationItem = {
  readonly key: string;
  readonly label: string;
  readonly iconName: string;
  readonly accessibilityLabel?: string;
};

export type BottomNavigationProps = ComponentTestProps & {
  readonly items: readonly BottomNavigationItem[];
  readonly selectedKey: string;
  readonly onSelect: (key: string) => void;
};

export type BottomSheetProps<Content = unknown> = ComponentTestProps & {
  readonly isOpen: boolean;
  readonly title: string;
  readonly accessibilityLabel?: string;
  readonly content: Content;
  readonly onDismiss: () => void;
};

export type SegmentOption<Value extends string = string> = {
  readonly value: Value;
  readonly label: string;
  readonly isDisabled?: boolean;
};

export type SegmentedControlProps<Value extends string = string> =
  ComponentTestProps & {
    readonly label: string;
    readonly options: readonly SegmentOption<Value>[];
    readonly value: Value;
    readonly onChange: (value: Value) => void;
  };

export type NumberStepperProps = ComponentTestProps & {
  readonly label: string;
  readonly value: number;
  readonly minimum: number;
  readonly maximum: number;
  readonly step: number;
  readonly decrementAccessibilityLabel: string;
  readonly incrementAccessibilityLabel: string;
  readonly isDisabled: boolean;
  readonly onChange: (value: number) => void;
};

export type TempoDisplayProps = ComponentTestProps & {
  readonly bpm: number;
  readonly label: string;
  readonly size: "compact" | "prominent";
  readonly isChanging: boolean;
  readonly activeBeatIndex?: number | null;
  readonly isPlaying?: boolean;
};

export type BeatIndicatorProps = ComponentTestProps & {
  readonly beatCount: number;
  readonly activeBeatIndex: number | null;
  readonly accentIndices: readonly number[];
  readonly isPlaying: boolean;
  readonly accessibilityLabel: string;
};

export type RhythmTokenModel = {
  readonly id: string;
  readonly type: "note" | "rest";
  readonly durationTicks: number;
  readonly startTick: number;
  readonly label: string;
  readonly isAccent: boolean;
};

export type RhythmTokenProps = ComponentTestProps & {
  readonly token: RhythmTokenModel;
  readonly isSelected: boolean;
  readonly isDisabled: boolean;
  readonly onPress: (id: string) => void;
  readonly onLongPress: (id: string) => void;
};

export type RhythmTimelineProps = ComponentTestProps & {
  readonly capacityTicks: number;
  readonly ticksPerBeat: number;
  readonly tokens: readonly RhythmTokenModel[];
  readonly selectedTokenId: string | null;
  readonly isReadOnly: boolean;
  readonly onSelectToken: (id: string) => void;
  readonly onMoveToken: (id: string, startTick: number) => void;
  readonly onSelectEmptyTick: (startTick: number) => void;
};

export type StatusBannerProps = ComponentTestProps & {
  readonly status: "info" | "success" | "warning" | "error";
  readonly title: string;
  readonly message?: string;
  readonly actionLabel?: string;
  readonly onAction?: () => void;
};

export type PermissionStateProps = ComponentTestProps & {
  readonly permission: "camera" | "microphone" | "photoLibrary";
  readonly status: "requesting" | "denied" | "blocked";
  readonly title: string;
  readonly message: string;
  readonly actionLabel: string;
  readonly onAction: () => void;
};

export type EmptyStateProps = ComponentTestProps & {
  readonly title: string;
  readonly message: string;
  readonly actionLabel?: string;
  readonly onAction?: () => void;
};

export type ErrorStateProps = ComponentTestProps & {
  readonly title: string;
  readonly message: string;
  readonly retryLabel?: string;
  readonly onRetry?: () => void;
};

export type LoadingStateProps = ComponentTestProps & {
  readonly accessibilityLabel: string;
  readonly message: string;
};

export type PrimaryCTAProps = ComponentTestProps & {
  readonly label: string;
  readonly onPress: () => void;
  readonly isDisabled?: boolean;
};

export type TopAppBarProps = ComponentTestProps & {
  readonly title?: string;
  readonly onBack?: () => void;
  readonly rightAction?: ReactNode;
};

export type ChoiceChipProps = ComponentTestProps & {
  readonly label: string;
  readonly isSelected: boolean;
  readonly onPress: () => void;
};

export type CountDisplayProps = ComponentTestProps & {
  readonly count: number | string;
  readonly label?: string;
};

export type RhythmPaletteProps = ComponentTestProps & {
  readonly onSelect: (type: "note" | "rest", durationTicks: number) => void;
};

export type MeasureProgressProps = ComponentTestProps & {
  readonly progress: number;
};

export type SoundLayerToggleProps = ComponentTestProps & {
  readonly label: string;
  readonly isEnabled: boolean;
  readonly onToggle: (isEnabled: boolean) => void;
};

export type TunerGaugeProps = ComponentTestProps & {
  readonly cents: number;
  readonly note: string;
};

export type PitchConfidenceProps = ComponentTestProps & {
  readonly confidence: number;
};

export type ImageCropToolbarProps = ComponentTestProps & {
  readonly onRotate: () => void;
  readonly onRetry: () => void;
  readonly onConfirm: () => void;
};
