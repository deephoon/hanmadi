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
import {
  UnsupportedAudioRecordingGateway,
  type AudioRecordingGateway,
} from "../application/sounds/AudioRecordingGateway";
import {
  InMemoryClickSoundRepository,
  type ClickSoundRepository,
} from "../application/sounds/ClickSoundRepository";
import {
  NoopSoundPreviewPlayer,
  type SoundPreviewPlayer,
} from "../application/sounds/SoundPreviewPlayer";
import {
  createSoundLibrary,
  type ClickSampleStore,
  type ClickSoundFileStore,
  type SoundLibrary,
} from "../application/sounds/createSoundLibrary";
import { ChantVoiceStore } from "../infrastructure/audio/ChantVoiceStore";
import { resolveAudioMode, type AudioMode } from "./audioMode";

const NO_SAMPLE_STORE: ClickSampleStore = {
  load: async () => false,
  forget: () => {},
};

const NO_SOUND_FILES: ClickSoundFileStore = {
  persist: async (sourceUri) => sourceUri,
  remove: async () => {},
};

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
  readonly soundLibrary: SoundLibrary;
  /** Where a screen leaves the syllables the metronome should speak. */
  readonly chantVoices: ChantVoiceStore;
};

export type AppContainerOptions = {
  readonly mode?: AudioMode;
  readonly bindings?: NativeAudioBindings;
  readonly createDeviceAudio?: DeviceAudioFactory;
  readonly settings?: SettingsStore;
  readonly screenAwake?: ScreenAwakeGateway;
  readonly images?: ImageWorkflowGateway;
  readonly imageAssets?: ImageAssetStore;
  readonly cards?: MeasureCardRepository;
  readonly microphonePermissions?: MicrophonePermissionGateway;
  readonly clickSounds?: ClickSoundRepository;
  readonly clickSoundFiles?: ClickSoundFileStore;
  readonly clickSamples?: ClickSampleStore;
  readonly chantVoices?: ChantVoiceStore;
  readonly recorder?: AudioRecordingGateway;
  readonly soundPreview?: SoundPreviewPlayer;
  readonly createId?: () => string;
  readonly now?: () => string;
};

let generatedId = 0;

function createDefaultId(): string {
  generatedId += 1;
  return `measure-${Date.now()}-${generatedId}`;
}

/**
 * Builds the Expo-runtime engine. Injected so the container stays constructible
 * in a plain Node test environment, where `expo-audio` cannot be imported.
 */
export type DeviceAudioFactory = () => {
  readonly metronome: AudioAdapters["metronome"];
  readonly tuner: AudioAdapters["tuner"];
};

function resolveAudio(
  mode: AudioMode,
  bindings: NativeAudioBindings,
  createDeviceAudio: DeviceAudioFactory | undefined,
): AudioResolution {
  if (mode === "mock") {
    return { status: "ready", adapters: createAudioAdapters({ mode: "mock" }) };
  }

  try {
    return {
      status: "ready",
      adapters: createAudioAdapters({ mode: "native", bindings }),
    };
  } catch (cause) {
    if (!(cause instanceof NativeAudioUnavailableError)) throw cause;

    // No Turbo Module in this build. The device engine still makes sound, so
    // falling back to it is honest as long as the UI says which engine plays.
    if (!createDeviceAudio) {
      return { status: "unavailable", reason: cause.message };
    }

    const device = createDeviceAudio();
    return {
      status: "ready",
      adapters: createAudioAdapters({
        mode: "device",
        metronome: device.metronome,
        tuner: device.tuner,
      }),
    };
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
  const settings = options.settings ?? new InMemorySettingsStore();
  const createId = options.createId ?? createDefaultId;
  const now = options.now ?? (() => new Date().toISOString());
  const soundLibrary = createSoundLibrary({
    sounds: options.clickSounds ?? new InMemoryClickSoundRepository(),
    files: options.clickSoundFiles ?? NO_SOUND_FILES,
    recorder: options.recorder ?? new UnsupportedAudioRecordingGateway(),
    samples: options.clickSamples ?? NO_SAMPLE_STORE,
    permissions: microphonePermissions,
    preview: options.soundPreview ?? new NoopSoundPreviewPlayer(),
    settings,
    createId,
    now,
  });
  const practiceFlowStore = createPracticeFlowStore();
  const editorStore = createRhythmEditorStore();
  const practiceSession = createPracticeSession({
    cards,
    flowStore: practiceFlowStore,
    editorStore,
    imageAssets,
    createId,
    now,
  });

  return {
    audio: resolveAudio(mode, bindings, options.createDeviceAudio),
    settings,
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
    soundLibrary,
    chantVoices: options.chantVoices ?? new ChantVoiceStore(),
  };
}
