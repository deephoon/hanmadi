import type { ChantSyllable } from "@hanmadi/domain";
import type { MicrophonePermissionGateway } from "../permissions/MicrophonePermissionGateway";
import type { SettingsStore } from "../settings/SettingsStore";
import { METRONOME_SOUND_SETTING_KEY } from "../settings/settingKeys";
import {
  RecordingError,
  type AudioRecordingGateway,
} from "./AudioRecordingGateway";
import {
  BUILTIN_CLICK_SOUNDS,
  BUILTIN_CLICK_SOUND_ID,
  isBuiltinClickSound,
  type ClickSound,
} from "./ClickSound";
import type { ClickSoundRepository } from "./ClickSoundRepository";
import type { SoundPreviewPlayer } from "./SoundPreviewPlayer";

/** Anything shorter is a tap on the button, not a usable click. */
const MIN_RECORDING_MS = 120;

export type ClickSampleStore = {
  /** Decodes and caches a recorded file so the engine can read it. */
  load(sound: ClickSound): Promise<boolean>;
  forget(soundId: string): void;
  /** Decoded PCM for a sound already loaded, when the store keeps it. */
  loadSample?(soundId: string): Int16Array | null;
};

/** A syllable ready to be mixed, placed in beats from the measure start. */
export type ChantVoice = {
  readonly offsetBeats: number;
  readonly pcm: Int16Array;
};

export type ClickSoundFileStore = {
  persist(sourceUri: string, assetKey: string): Promise<string>;
  remove(uri: string): Promise<void>;
};

export type SoundLibraryOptions = {
  readonly sounds: ClickSoundRepository;
  readonly files: ClickSoundFileStore;
  readonly recorder: AudioRecordingGateway;
  readonly samples: ClickSampleStore;
  readonly permissions: MicrophonePermissionGateway;
  readonly preview: SoundPreviewPlayer;
  readonly settings: SettingsStore;
  readonly createId: () => string;
  readonly now: () => string;
};

export type SoundLibrary = ReturnType<typeof createSoundLibrary>;

/**
 * Owns the recorded-click lifecycle: permission, capture, persistence, and the
 * decoded sample the engine mixes. Screens call this instead of touching the
 * recorder or the repository directly.
 */
export function createSoundLibrary(options: SoundLibraryOptions) {
  const {
    sounds,
    files,
    recorder,
    samples,
    permissions,
    preview,
    settings,
    createId,
    now,
  } = options;

  async function list(): Promise<readonly ClickSound[]> {
    const recorded = await sounds.list();
    // Chant syllables are chosen by what they say, not from the voice list.
    return [
      ...BUILTIN_CLICK_SOUNDS,
      ...recorded.filter((sound) => sound.chantSyllable === undefined),
    ];
  }

  /** The syllables recorded so far, keyed by what they say. */
  async function listChantRecordings(): Promise<
    ReadonlyMap<string, ClickSound>
  > {
    const recorded = await sounds.list();
    return new Map(
      recorded
        .filter((sound) => sound.chantSyllable !== undefined)
        .map((sound) => [sound.chantSyllable as string, sound]),
    );
  }

  function selectedId(): string {
    try {
      const stored = settings.get(METRONOME_SOUND_SETTING_KEY);
      return typeof stored === "string" && stored.length > 0
        ? stored
        : BUILTIN_CLICK_SOUND_ID;
    } catch {
      return BUILTIN_CLICK_SOUND_ID;
    }
  }

  async function select(soundId: string): Promise<void> {
    if (!isBuiltinClickSound(soundId)) {
      const recorded = (await sounds.list()).find(
        (sound) => sound.id === soundId,
      );
      if (!recorded) return;
      await samples.load(recorded);
    }
    settings.set(METRONOME_SOUND_SETTING_KEY, soundId);
  }

  /** Loads the selected sound's PCM at startup so the first play is instant. */
  async function primeSelected(): Promise<void> {
    const id = selectedId();
    if (isBuiltinClickSound(id)) return;
    const recorded = (await sounds.list()).find((sound) => sound.id === id);
    if (!recorded) {
      settings.set(METRONOME_SOUND_SETTING_KEY, BUILTIN_CLICK_SOUND_ID);
      return;
    }
    await samples.load(recorded);
  }

  /**
   * Turns named syllables into the voices the engine mixes, decoding each
   * recording on the way. A syllable with no recording is skipped, so a
   * half-finished chant still says the words it has.
   */
  async function chantVoicesFor(
    syllables: readonly ChantSyllable[],
    ticksPerBeat: number,
  ): Promise<readonly ChantVoice[]> {
    if (ticksPerBeat <= 0) return [];

    const recordings = await listChantRecordings();
    const voices: ChantVoice[] = [];

    for (const { tick, text } of syllables) {
      const recorded = recordings.get(text);
      if (!recorded) continue;

      await samples.load(recorded);
      const pcm = samples.loadSample?.(recorded.id);
      if (!pcm || pcm.length === 0) continue;

      voices.push({ offsetBeats: tick / ticksPerBeat, pcm });
    }

    return voices;
  }

  async function startRecording(): Promise<void> {
    const permission = await permissions.request();
    if (!permission.granted) {
      throw new RecordingError(
        "permission-denied",
        "마이크 권한이 필요합니다.",
      );
    }
    await recorder.start();
  }

  async function finishRecording(
    name: string,
    options: { readonly chantSyllable?: string } = {},
  ): Promise<ClickSound> {
    const captured = await recorder.stop();
    if (captured.durationMs < MIN_RECORDING_MS) {
      throw new RecordingError(
        "too-short",
        "녹음이 너무 짧습니다. 조금 더 길게 소리를 내주세요.",
      );
    }

    const id = createId();
    const uri = await files.persist(captured.uri, id);

    const sound: ClickSound = {
      id,
      name: name.trim().length > 0 ? name.trim() : "내 소리",
      kind: "recorded",
      uri,
      durationMs: captured.durationMs,
      createdAt: now(),
      ...(options.chantSyllable === undefined
        ? {}
        : { chantSyllable: options.chantSyllable }),
    };

    const decoded = await samples.load(sound);
    if (!decoded) {
      await files.remove(uri);
      throw new RecordingError(
        "unsupported",
        "이 기기의 녹음 형식은 메트로놈 음으로 사용할 수 없습니다.",
      );
    }

    // A syllable holds one recording; saying it again replaces the old take.
    if (options.chantSyllable !== undefined) {
      const previous = (await sounds.list()).find(
        (candidate) => candidate.chantSyllable === options.chantSyllable,
      );
      if (previous) await remove(previous.id);
    }

    await sounds.save(sound);
    return sound;
  }

  async function cancelRecording(): Promise<void> {
    await recorder.cancel();
  }

  /** Plays a stored recording once. Built-in sounds have no file to play. */
  async function previewSound(soundId: string): Promise<boolean> {
    const recorded = (await sounds.list()).find(
      (sound) => sound.id === soundId,
    );
    if (!recorded) return false;

    await preview.play(recorded.uri!, recorded.trimStartMs);
    return true;
  }

  async function rename(soundId: string, name: string): Promise<boolean> {
    const trimmed = name.trim();
    if (trimmed.length === 0) return false;
    return sounds.rename(soundId, trimmed);
  }

  async function remove(soundId: string): Promise<boolean> {
    if (isBuiltinClickSound(soundId)) return false;

    const target = (await sounds.list()).find((sound) => sound.id === soundId);
    if (!target) return false;

    const removed = await sounds.remove(soundId);
    if (!removed) return false;

    // The file and the cached PCM go with the row, matching how deleting a
    // measure card also deletes its image.
    await files.remove(target.uri);
    samples.forget(soundId);

    if (selectedId() === soundId) {
      settings.set(METRONOME_SOUND_SETTING_KEY, BUILTIN_CLICK_SOUND_ID);
    }
    return true;
  }

  async function updateTrim(
    soundId: string,
    trimStartMs?: number,
    trimEndMs?: number,
  ): Promise<boolean> {
    const updated = await sounds.updateTrim(soundId, trimStartMs, trimEndMs);
    if (!updated) return false;

    // Reload the sound into the cache so the metronome uses the new trim
    const target = (await sounds.list()).find((sound) => sound.id === soundId);
    if (target) {
      samples.forget(soundId);
      await samples.load(target);
    }
    return true;
  }

  return {
    list,
    listChantRecordings,
    chantVoicesFor,
    selectedId,
    select,
    primeSelected,
    startRecording,
    finishRecording,
    cancelRecording,
    previewSound,
    rename,
    updateTrim,
    remove,
  };
}
