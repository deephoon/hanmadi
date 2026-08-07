import { createRhythmEditorStore } from "../application/editor/createRhythmEditorStore";
import { createPracticeFlowStore } from "../application/flow/createPracticeFlowStore";
import { createPlaybackStore } from "../application/playback/createPlaybackStore";
import { createTunerStore } from "../application/tuner/createTunerStore";
import { createPracticeSession } from "../application/practice/createPracticeSession";
import type { ImageWorkflowGateway } from "../application/image/ImageWorkflowGateway";
import {
  PassthroughImageAssetStore,
  type ImageAssetStore,
} from "../application/image/ImageAssetStore";
import type { MeasureCardRepository } from "../application/repositories/MeasureCardRepository";
import {
  InMemoryMicrophonePermissionGateway,
  type MicrophonePermissionGateway,
} from "../application/permissions/MicrophonePermissionGateway";
import type { SettingsStore } from "../application/settings/SettingsStore";
import {
  NoopScreenAwakeGateway,
  type ScreenAwakeGateway,
} from "../application/settings/ScreenAwakeGateway";
import { InMemorySettingsStore } from "../infrastructure/settings/InMemorySettingsStore";
import { InMemoryImageWorkflowGateway } from "../application/image/ImageWorkflowGateway";
import { InMemoryMeasureCardRepository } from "../infrastructure/storage/InMemoryMeasureCardRepository";
import {
  createAudioAdapters,
  NativeAudioUnavailableError,
  type AudioAdapters,
  type NativeAudioBindings,
} from "../native/adapters/createNativeAudioAdapters";
import { resolveAudioMode, type AudioMode } from "./audioMode";

/**
 * Resolving the real Turbo Module bindings pulls in React Native, so that step
 * belongs to `AppContainerProvider`. Defaulting to no bindings here keeps the
 * container testable in a plain Node environment and, in native mode, yields the
 * same honest "unavailable" result that an unlinked build would.
 */
const NO_BINDINGS: NativeAudioBindings = { metronome: null, tuner: null };

/**
 * Audio availability is part of the container's value, not an exception thrown
 * during construction. The app must still start — and say so honestly — when no
 * native audio module is registered.
 */
export type AudioResolution =
  | { readonly status: "ready"; readonly adapters: AudioAdapters }
  | { readonly status: "unavailable"; readonly reason: string };

export type AppContainer = {
  readonly audio: AudioResolution;
  readonly settings: SettingsStore;
  readonly screenAwake: ScreenAwakeGateway;
  readonly images: ImageWorkflowGateway;
  readonly imageAssets: ImageAssetStore;
  readonly cards: MeasureCardRepository;
  readonly microphonePermissions: MicrophonePermissionGateway;
  readonly practiceFlowStore: ReturnType<typeof createPracticeFlowStore>;
  readonly editorStore: ReturnType<typeof createRhythmEditorStore>;
  readonly practiceSession: ReturnType<typeof createPracticeSession>;
  readonly playbackStore: ReturnType<typeof createPlaybackStore>;
  readonly tunerStore: ReturnType<typeof createTunerStore>;
};

export type AppContainerOptions = {
  readonly mode?: AudioMode;
  readonly bindings?: NativeAudioBindings;
  readonly settings?: SettingsStore;
  readonly screenAwake?: ScreenAwakeGateway;
  readonly images?: ImageWorkflowGateway;
  readonly imageAssets?: ImageAssetStore;
  readonly cards?: MeasureCardRepository;
  readonly microphonePermissions?: MicrophonePermissionGateway;
  readonly createId?: () => string;
  readonly now?: () => string;
};

let generatedId = 0;

function createDefaultId(): string {
  generatedId += 1;
  return `measure-${Date.now()}-${generatedId}`;
}

function resolveAudio(
  mode: AudioMode,
  bindings: NativeAudioBindings,
): AudioResolution {
  try {
    const adapters =
      mode === "mock"
        ? createAudioAdapters({ mode: "mock" })
        : createAudioAdapters({ mode: "native", bindings });
    return { status: "ready", adapters };
  } catch (cause) {
    if (cause instanceof NativeAudioUnavailableError) {
      return { status: "unavailable", reason: cause.message };
    }
    throw cause;
  }
}

export function createAppContainer(
  options: AppContainerOptions = {},
): AppContainer {
  const mode = options.mode ?? resolveAudioMode();
  const bindings = options.bindings ?? NO_BINDINGS;
  const cards = options.cards ?? new InMemoryMeasureCardRepository();
  const imageAssets = options.imageAssets ?? new PassthroughImageAssetStore();
  const microphonePermissions =
    options.microphonePermissions ?? new InMemoryMicrophonePermissionGateway();
  const practiceFlowStore = createPracticeFlowStore();
  const editorStore = createRhythmEditorStore();
  const practiceSession = createPracticeSession({
    cards,
    flowStore: practiceFlowStore,
    editorStore,
    imageAssets,
    createId: options.createId ?? createDefaultId,
    now: options.now ?? (() => new Date().toISOString()),
  });

  return {
    audio: resolveAudio(mode, bindings),
    settings: options.settings ?? new InMemorySettingsStore(),
    screenAwake: options.screenAwake ?? new NoopScreenAwakeGateway(),
    images: options.images ?? new InMemoryImageWorkflowGateway(),
    imageAssets,
    cards,
    microphonePermissions,
    practiceFlowStore,
    editorStore,
    practiceSession,
    playbackStore: createPlaybackStore(),
    tunerStore: createTunerStore(),
  };
}
