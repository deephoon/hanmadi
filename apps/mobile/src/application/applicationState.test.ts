import { createTimeSignature, type MeasureCard } from "@hanmadi/domain";
import { describe, expect, it } from "vitest";

import { createInterruptionStore } from "./audio/createInterruptionStore";
import { createRhythmEditorStore } from "./editor/createRhythmEditorStore";
import { createPracticeFlowStore } from "./flow/createPracticeFlowStore";
import { createPermissionStore } from "./permissions/createPermissionStore";
import { createPlaybackStore } from "./playback/createPlaybackStore";
import { createTunerStore } from "./tuner/createTunerStore";
import { InMemorySettingsStore } from "../infrastructure/settings/InMemorySettingsStore";
import { InMemoryMeasureCardRepository } from "../infrastructure/storage/InMemoryMeasureCardRepository";

function createCard(): MeasureCard {
  return {
    id: "card-1",
    title: "첫 마디",
    croppedImageUri: "file:///cards/card-1.png",
    bpm: 80,
    timeSignature: createTimeSignature(4, 4),
    countMode: "number",
    rhythmEvents: [
      {
        id: "note-1",
        type: "note",
        durationTicks: 240,
        startTick: 0,
        accent: true,
        percussionSound: "stick",
      },
    ],
    instrumentMode: "melodic",
    practiceSettings: {
      countInBars: 1,
      repeatCount: "infinite",
      voiceCountEnabled: true,
      rhythmVoiceEnabled: false,
      clickEnabled: true,
      percussionEnabled: false,
      startBpm: 80,
      targetBpm: 80,
      bpmStep: 5,
    },
    createdAt: "2026-08-04T00:00:00.000Z",
    updatedAt: "2026-08-04T00:00:00.000Z",
  };
}

describe("practice creation state", () => {
  it("preserves capture and crop data through measure setup", () => {
    const store = createPracticeFlowStore();

    store.getState().selectSource("file:///source.jpg");
    store.getState().completeCrop("file:///crop.jpg");
    store.getState().completeSetup({
      title: "느린 마디",
      bpm: 72,
      timeSignature: createTimeSignature(6, 8),
      countMode: "rhythm",
    });

    expect(store.getState()).toMatchObject({
      step: "editor",
      sourceImageUri: "file:///source.jpg",
      croppedImageUri: "file:///crop.jpg",
      setup: { title: "느린 마디", bpm: 72, countMode: "rhythm" },
    });
  });
});

describe("editor and persisted state separation", () => {
  it("edits a draft without mutating the persisted card or baseline", () => {
    const persistedCard = createCard();
    const store = createRhythmEditorStore();

    store.getState().open(persistedCard);
    store.getState().replaceEvents([
      ...persistedCard.rhythmEvents,
      {
        id: "note-2",
        type: "rest",
        durationTicks: 720,
        startTick: 240,
        accent: false,
        percussionSound: "stick",
      },
    ]);

    expect(store.getState().draft?.rhythmEvents).toHaveLength(2);
    expect(store.getState().persistedBaseline?.rhythmEvents).toHaveLength(1);
    expect(persistedCard.rhythmEvents).toHaveLength(1);
    expect(store.getState().isDirty).toBe(true);
  });
});

describe("audio, permission, and tuner state", () => {
  it("stores an audio initialization failure without marking playback active", () => {
    const store = createPlaybackStore();

    store.getState().beginPreparing();
    store
      .getState()
      .fail("initialization-failed", "소리를 시작하지 못했습니다");

    expect(store.getState()).toMatchObject({
      status: "error",
      isPlaying: false,
      error: { code: "initialization-failed" },
    });
  });

  it("preserves a denied permission and whether the system can ask again", () => {
    const store = createPermissionStore();

    store.getState().setDenied("camera", false);

    expect(store.getState().camera).toEqual({
      status: "blocked",
      canAskAgain: false,
    });
  });

  it("represents a tuner with no usable input", () => {
    const store = createTunerStore();

    store.getState().startListening();

    expect(store.getState()).toMatchObject({
      status: "listening-no-input",
      latestSample: null,
    });
  });

  it("keeps output route and interruption state outside playback state", () => {
    const interruption = createInterruptionStore();
    const playback = createPlaybackStore();

    interruption.getState().routeChanged("bluetooth-a2dp");
    interruption.getState().interruptionBegan("phone-call");

    expect(interruption.getState()).toMatchObject({
      status: "interrupted",
      routeId: "bluetooth-a2dp",
      reason: "phone-call",
    });
    expect(playback.getState().status).toBe("idle");
  });
});

describe("in-memory infrastructure contracts", () => {
  it("round-trips a card without sharing mutable object references", async () => {
    const repository = new InMemoryMeasureCardRepository();
    const card = createCard();

    await repository.save(card);
    const firstRead = await repository.getById(card.id);
    expect(firstRead).toEqual(card);
    expect(firstRead).not.toBe(card);
    expect(firstRead?.rhythmEvents).not.toBe(card.rhythmEvents);

    await repository.save({ ...card, title: "수정된 제목" });
    expect(firstRead?.title).toBe("첫 마디");
    expect((await repository.getById(card.id))?.title).toBe("수정된 제목");
  });

  it("stores only scalar settings and removes them", () => {
    const settings = new InMemorySettingsStore();

    settings.set("lastBpm", 96);
    expect(settings.get("lastBpm")).toBe(96);
    expect(settings.remove("lastBpm")).toBe(true);
    expect(settings.get("lastBpm")).toBeUndefined();
  });
});
