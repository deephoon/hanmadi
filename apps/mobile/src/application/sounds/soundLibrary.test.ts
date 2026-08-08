import { beforeEach, describe, expect, it } from "vitest";

import { InMemorySettingsStore } from "../../infrastructure/settings/InMemorySettingsStore";
import { METRONOME_SOUND_SETTING_KEY } from "../settings/settingKeys";
import {
  RecordingError,
  type AudioRecordingGateway,
  type RecordedAudio,
} from "./AudioRecordingGateway";
import { BUILTIN_CLICK_SOUND_ID } from "./ClickSound";
import { InMemoryClickSoundRepository } from "./ClickSoundRepository";
import {
  createSoundLibrary,
  type ClickSampleStore,
  type ClickSoundFileStore,
} from "./createSoundLibrary";

class FakeRecorder implements AudioRecordingGateway {
  captured: RecordedAudio = { uri: "file:///tmp/take.wav", durationMs: 600 };
  started = 0;
  cancelled = 0;

  async start(): Promise<void> {
    this.started += 1;
  }
  async stop(): Promise<RecordedAudio> {
    return this.captured;
  }
  async cancel(): Promise<void> {
    this.cancelled += 1;
  }
}

function createHarness(options: { decodable?: boolean } = {}) {
  const sounds = new InMemoryClickSoundRepository();
  const settings = new InMemorySettingsStore();
  const recorder = new FakeRecorder();
  let permissionResult = { granted: true, canAskAgain: true };
  const permissions = {
    request: async () => permissionResult,
    openSettings: async () => undefined,
  };
  const stored = new Map<string, string>();
  const cached = new Set<string>();

  const files: ClickSoundFileStore = {
    persist: async (sourceUri, assetKey) => {
      const uri = `file:///sounds/${assetKey}.wav`;
      stored.set(uri, sourceUri);
      return uri;
    },
    remove: async (uri) => {
      stored.delete(uri);
    },
  };

  const samples: ClickSampleStore = {
    load: async (sound) => {
      if (options.decodable === false) return false;
      cached.add(sound.id);
      return true;
    },
    forget: (soundId) => {
      cached.delete(soundId);
    },
    loadSample: (soundId) =>
      cached.has(soundId) ? Int16Array.from([1, 2, 3]) : null,
  };

  let nextId = 0;
  const previewed: { uri: string; trimStartMs?: number }[] = [];
  const library = createSoundLibrary({
    sounds,
    files,
    recorder,
    samples,
    permissions,
    preview: {
      play: async (uri: string, trimStartMs?: number) => {
        previewed.push(
          trimStartMs === undefined ? { uri } : { uri, trimStartMs },
        );
      },
      stop: async () => {},
    },
    settings,
    createId: () => {
      nextId += 1;
      return `sound-${nextId}`;
    },
    now: () => "2026-08-08T00:00:00.000Z",
  });

  return {
    library,
    sounds,
    settings,
    recorder,
    denyPermission: () => {
      permissionResult = { granted: false, canAskAgain: true };
    },
    storedFiles: stored,
    cachedSamples: cached,
    previewed,
  };
}

describe("createSoundLibrary", () => {
  let harness: ReturnType<typeof createHarness>;

  beforeEach(() => {
    harness = createHarness();
  });

  it("always offers the built-in click", async () => {
    const list = await harness.library.list();

    expect(list.map((sound) => sound.id)).toEqual([BUILTIN_CLICK_SOUND_ID]);
    expect(harness.library.selectedId()).toBe(BUILTIN_CLICK_SOUND_ID);
  });

  it("stores a recording and its decoded sample", async () => {
    await harness.library.startRecording();
    const sound = await harness.library.finishRecording("나무 소리");

    expect(harness.recorder.started).toBe(1);
    expect(sound.kind).toBe("recorded");
    expect(sound.name).toBe("나무 소리");
    expect(harness.storedFiles.has(sound.uri)).toBe(true);
    expect(harness.cachedSamples.has(sound.id)).toBe(true);
    expect(await harness.library.list()).toHaveLength(2);
  });

  it("names an unnamed recording rather than saving an empty label", async () => {
    await harness.library.startRecording();

    const sound = await harness.library.finishRecording("   ");

    expect(sound.name).toBe("내 소리");
  });

  it("refuses a recording that is too short to be a click", async () => {
    harness.recorder.captured = { uri: "file:///tmp/tap.wav", durationMs: 40 };
    await harness.library.startRecording();

    await expect(harness.library.finishRecording("탭")).rejects.toThrow(
      RecordingError,
    );
    expect(await harness.library.list()).toHaveLength(1);
  });

  it("refuses to record without microphone permission", async () => {
    harness.denyPermission();

    await expect(harness.library.startRecording()).rejects.toMatchObject({
      code: "permission-denied",
    });
    expect(harness.recorder.started).toBe(0);
  });

  it("discards the file when the recording cannot be decoded", async () => {
    const undecodable = createHarness({ decodable: false });
    await undecodable.library.startRecording();

    await expect(
      undecodable.library.finishRecording("소리"),
    ).rejects.toMatchObject({ code: "unsupported" });
    expect(undecodable.storedFiles.size).toBe(0);
    expect(await undecodable.library.list()).toHaveLength(1);
  });

  it("selects a recorded sound and remembers it", async () => {
    await harness.library.startRecording();
    const sound = await harness.library.finishRecording("클랩");

    await harness.library.select(sound.id);

    expect(harness.library.selectedId()).toBe(sound.id);
    expect(harness.settings.get(METRONOME_SOUND_SETTING_KEY)).toBe(sound.id);
  });

  it("ignores selection of a sound that no longer exists", async () => {
    await harness.library.select("sound-missing");

    expect(harness.library.selectedId()).toBe(BUILTIN_CLICK_SOUND_ID);
  });

  it("deletes the row, the file, and the cached sample together", async () => {
    await harness.library.startRecording();
    const sound = await harness.library.finishRecording("클랩");
    await harness.library.select(sound.id);

    const removed = await harness.library.remove(sound.id);

    expect(removed).toBe(true);
    expect(harness.storedFiles.size).toBe(0);
    expect(harness.cachedSamples.size).toBe(0);
    // The metronome must not keep pointing at a deleted sound.
    expect(harness.library.selectedId()).toBe(BUILTIN_CLICK_SOUND_ID);
  });

  it("plays a stored recording back so it can be judged before use", async () => {
    await harness.library.startRecording();
    const sound = await harness.library.finishRecording("클랩");

    expect(await harness.library.previewSound(sound.id)).toBe(true);
    expect(harness.previewed).toEqual([{ uri: sound.uri }]);
  });

  it("stores a trim point and re-decodes the sample the metronome mixes", async () => {
    await harness.library.startRecording();
    const sound = await harness.library.finishRecording("클랩");

    expect(await harness.library.updateTrim(sound.id, 120)).toBe(true);

    const stored = (await harness.sounds.list()).find(
      (candidate) => candidate.id === sound.id,
    );
    expect(stored?.trimStartMs).toBe(120);
    // Forgotten and reloaded, so the engine is not left holding the untrimmed
    // click it decoded when the sound was first recorded.
    expect(harness.cachedSamples.has(sound.id)).toBe(true);
  });

  it("previews from the trim point so it matches what the metronome plays", async () => {
    await harness.library.startRecording();
    const sound = await harness.library.finishRecording("클랩");
    await harness.library.updateTrim(sound.id, 120);

    await harness.library.previewSound(sound.id);

    expect(harness.previewed).toEqual([{ uri: sound.uri, trimStartMs: 120 }]);
  });

  it("reports an unknown sound instead of trimming nothing", async () => {
    expect(await harness.library.updateTrim("missing", 120)).toBe(false);
  });

  it("reports that a built-in sound has nothing to preview", async () => {
    expect(await harness.library.previewSound(BUILTIN_CLICK_SOUND_ID)).toBe(
      false,
    );
    expect(harness.previewed).toHaveLength(0);
  });

  it("never deletes a built-in sound", async () => {
    expect(await harness.library.remove(BUILTIN_CLICK_SOUND_ID)).toBe(false);
  });

  it("places each recorded syllable at its beat and skips the rest", async () => {
    await harness.library.startRecording();
    await harness.library.finishRecording("토", { chantSyllable: "토" });

    const voices = await harness.library.chantVoicesFor(
      [
        { tick: 0, text: "토" },
        { tick: 240, text: "마" }, // never recorded
        { tick: 480, text: "토" },
      ],
      240,
    );

    expect(voices.map(({ offsetBeats }) => offsetBeats)).toEqual([0, 2]);
    expect(voices[0]?.pcm.length).toBe(3);
  });

  it("says nothing when no syllable has been recorded yet", async () => {
    expect(
      await harness.library.chantVoicesFor([{ tick: 0, text: "토" }], 240),
    ).toEqual([]);
  });

  it("keeps a recorded chant syllable out of the click voice list", async () => {
    await harness.library.startRecording();
    await harness.library.finishRecording("토", { chantSyllable: "토" });

    // The voice list is what the player picks a metronome click from.
    expect((await harness.library.list()).map(({ id }) => id)).toEqual([
      BUILTIN_CLICK_SOUND_ID,
    ]);
    expect([...(await harness.library.listChantRecordings()).keys()]).toEqual([
      "토",
    ]);
  });

  it("replaces the earlier take when a syllable is said again", async () => {
    await harness.library.startRecording();
    const first = await harness.library.finishRecording("토", {
      chantSyllable: "토",
    });
    await harness.library.startRecording();
    const second = await harness.library.finishRecording("토", {
      chantSyllable: "토",
    });

    const recordings = await harness.library.listChantRecordings();
    expect(recordings.size).toBe(1);
    expect(recordings.get("토")?.id).toBe(second.id);
    // The stale take must not leave its file or decoded sample behind.
    expect(harness.storedFiles.has(first.uri)).toBe(false);
    expect(harness.cachedSamples.has(first.id)).toBe(false);
  });

  it("renames a recording but rejects a blank name", async () => {
    await harness.library.startRecording();
    const sound = await harness.library.finishRecording("첫 소리");

    expect(await harness.library.rename(sound.id, "  두 번째  ")).toBe(true);
    expect(await harness.library.rename(sound.id, "   ")).toBe(false);

    const list = await harness.library.list();
    expect(list.find((item) => item.id === sound.id)?.name).toBe("두 번째");
  });

  it("falls back to the built-in click when the stored selection is gone", async () => {
    harness.settings.set(METRONOME_SOUND_SETTING_KEY, "sound-removed");

    await harness.library.primeSelected();

    expect(harness.library.selectedId()).toBe(BUILTIN_CLICK_SOUND_ID);
  });
});
