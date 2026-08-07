import { createTimeSignature } from "@hanmadi/domain";
import { describe, expect, it } from "vitest";

import { createRhythmEditorStore } from "../editor/createRhythmEditorStore";
import { createPracticeFlowStore } from "../flow/createPracticeFlowStore";
import { InMemoryMeasureCardRepository } from "../../infrastructure/storage/InMemoryMeasureCardRepository";
import type {
  ImageAssetStore,
  PersistedImageAsset,
} from "../image/ImageAssetStore";
import { createPracticeSession } from "./createPracticeSession";

class TrackingImageAssetStore implements ImageAssetStore {
  readonly persisted: string[] = [];
  readonly removed: string[] = [];

  async persist(
    sourceUri: string,
    assetKey: string,
  ): Promise<PersistedImageAsset> {
    this.persisted.push(sourceUri);
    return { uri: `file:///documents/${assetKey}.jpg`, created: true };
  }

  async remove(uri: string): Promise<void> {
    this.removed.push(uri);
  }
}

function createSession(options: { imageAssets?: ImageAssetStore } = {}) {
  const cards = new InMemoryMeasureCardRepository();
  const flowStore = createPracticeFlowStore();
  const editorStore = createRhythmEditorStore();
  const session = createPracticeSession({
    cards,
    flowStore,
    editorStore,
    ...(options.imageAssets ? { imageAssets: options.imageAssets } : {}),
    createId: () => "card-1",
    now: () => "2026-08-07T00:00:00.000Z",
  });

  flowStore.getState().selectSource("file:///source.jpg");
  flowStore.getState().completeCrop("file:///cropped.jpg");
  flowStore.getState().completeSetup({
    title: "첫 마디",
    bpm: 80,
    timeSignature: createTimeSignature(4, 4),
    countMode: "number",
  });

  return { cards, editorStore, session };
}

describe("practice session", () => {
  it("creates a draft, edits it, and persists it only after explicit save", async () => {
    const { cards, editorStore, session } = createSession();

    const draftId = session.createDraft();
    expect(draftId).toBe("card-1");
    expect(editorStore.getState().persistedBaseline).toBeNull();
    await expect(cards.getById(draftId)).resolves.toBeNull();

    expect(session.insertAt(0, "note", 240)).toBe(true);
    expect(session.fillRemainingWithRests()).toBe(true);
    expect(editorStore.getState().validation?.status).toBe("valid");

    const saved = await session.save();

    expect(saved.rhythmEvents).toHaveLength(3);
    await expect(cards.getById(draftId)).resolves.toEqual(saved);
    expect(editorStore.getState().isDirty).toBe(false);
  });

  it("supports undo and redo without mutating the persisted baseline", () => {
    const { editorStore, session } = createSession();
    session.createDraft();

    session.insertAt(0, "note", 240);
    expect(editorStore.getState().draft?.rhythmEvents).toHaveLength(1);

    expect(session.undo()).toBe(true);
    expect(editorStore.getState().draft?.rhythmEvents).toHaveLength(0);
    expect(session.redo()).toBe(true);
    expect(editorStore.getState().draft?.rhythmEvents).toHaveLength(1);
  });

  it("rejects overlapping input and preserves the current draft", () => {
    const { editorStore, session } = createSession();
    session.createDraft();

    expect(session.insertAt(0, "note", 240)).toBe(true);
    expect(session.insertAt(120, "rest", 240)).toBe(false);
    expect(editorStore.getState().draft?.rhythmEvents).toHaveLength(1);
  });

  it("moves and removes events through domain-validated edits", () => {
    const { editorStore, session } = createSession();
    session.createDraft();
    session.insertAt(0, "note", 240);
    session.insertAt(240, "note", 240);

    expect(session.move("event-1", 480)).toBe(true);
    expect(
      editorStore
        .getState()
        .draft?.rhythmEvents.find(({ id }) => id === "event-1")?.startTick,
    ).toBe(480);

    expect(session.remove("event-0")).toBe(true);
    expect(
      editorStore.getState().draft?.rhythmEvents.map(({ id }) => id),
    ).toEqual(["event-1"]);
  });

  it("reopens a saved card as a clean editable draft", async () => {
    const { editorStore, session } = createSession();
    session.createDraft();
    session.insertAt(0, "note", 240);
    session.fillRemainingWithRests();
    await session.save();

    editorStore.getState().replaceEvents([]);
    const reopened = await session.open("card-1");

    expect(reopened?.id).toBe("card-1");
    expect(editorStore.getState().draft?.rhythmEvents).toHaveLength(3);
    expect(editorStore.getState().isDirty).toBe(false);
  });

  it("persists a temporary crop before saving and removes it with the card", async () => {
    const imageAssets = new TrackingImageAssetStore();
    const { cards, session } = createSession({ imageAssets });
    session.createDraft();
    session.insertAt(0, "note", 240);
    session.fillRemainingWithRests();

    const saved = await session.save();

    expect(imageAssets.persisted).toEqual(["file:///cropped.jpg"]);
    expect(saved.croppedImageUri).toBe(
      "file:///documents/card-1-2026-08-07T00_00_00_000Z.jpg",
    );

    await expect(session.delete("card-1")).resolves.toBe(true);
    await expect(cards.getById("card-1")).resolves.toBeNull();
    expect(imageAssets.removed).toEqual([saved.croppedImageUri]);
  });

  it("removes a newly copied image when the card transaction fails", async () => {
    const imageAssets = new TrackingImageAssetStore();
    const { cards, session } = createSession({ imageAssets });
    session.createDraft();
    session.insertAt(0, "note", 240);
    session.fillRemainingWithRests();
    cards.save = async () => {
      throw new Error("disk full");
    };

    await expect(session.save()).rejects.toThrow("disk full");
    expect(imageAssets.removed).toEqual([
      "file:///documents/card-1-2026-08-07T00_00_00_000Z.jpg",
    ]);
  });

  it("allocates an event id that cannot collide with a reopened draft", async () => {
    const { cards, editorStore, session } = createSession();
    session.createDraft();
    session.insertAt(0, "note", 240);
    session.fillRemainingWithRests();
    const saved = await session.save();
    const seeded = {
      ...saved,
      rhythmEvents: saved.rhythmEvents.map((event, index) =>
        index === 1 ? { ...event, id: "event-1" } : event,
      ),
    };
    await cards.save(seeded);
    await session.open("card-1");

    const existingIds = editorStore
      .getState()
      .draft?.rhythmEvents.map(({ id }) => id);
    const gap = editorStore
      .getState()
      .draft?.rhythmEvents.find(
        ({ id, type }) => type === "rest" && id !== "event-1",
      );
    expect(gap).toBeDefined();
    session.remove(gap!.id);
    expect(session.insertAt(gap!.startTick, "note", gap!.durationTicks)).toBe(
      true,
    );

    const nextIds = editorStore
      .getState()
      .draft?.rhythmEvents.map(({ id }) => id);
    expect(new Set(nextIds).size).toBe(nextIds?.length);
    expect(nextIds).not.toEqual(existingIds);
  });
});
