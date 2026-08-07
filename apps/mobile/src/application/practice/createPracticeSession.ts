import {
  fillRemainingWithRest,
  insertRhythmEvent,
  moveRhythmEvent,
  type MeasureCard,
  type RhythmEvent,
  type RhythmEventType,
} from "@hanmadi/domain";

import type { ReturnTypeOfCreateRhythmEditorStore } from "../editor/createRhythmEditorStore";
import type { ReturnTypeOfCreatePracticeFlowStore } from "../flow/createPracticeFlowStore";
import {
  PassthroughImageAssetStore,
  type ImageAssetStore,
} from "../image/ImageAssetStore";
import type { MeasureCardRepository } from "../repositories/MeasureCardRepository";

export type PracticeSessionOptions = {
  readonly cards: MeasureCardRepository;
  readonly flowStore: ReturnTypeOfCreatePracticeFlowStore;
  readonly editorStore: ReturnTypeOfCreateRhythmEditorStore;
  readonly imageAssets?: ImageAssetStore;
  readonly createId: () => string;
  readonly now: () => string;
};

export function createPracticeSession(_options: PracticeSessionOptions) {
  const options = _options;
  const imageAssets = options.imageAssets ?? new PassthroughImageAssetStore();
  const undoStack: RhythmEvent[][] = [];
  const redoStack: RhythmEvent[][] = [];
  let eventSequence = 0;

  function currentDraft(): MeasureCard {
    const draft = options.editorStore.getState().draft;
    if (!draft) throw new Error("Editor draft is not open");
    return draft;
  }

  function cloneEvents(events: readonly RhythmEvent[]): RhythmEvent[] {
    return events.map((event) => ({ ...event }));
  }

  function replaceAfterEdit(events: readonly RhythmEvent[]): void {
    const current = currentDraft();
    undoStack.push(cloneEvents(current.rhythmEvents));
    redoStack.length = 0;
    options.editorStore.getState().replaceEvents(events);
  }

  function nextEventId(events: readonly RhythmEvent[]): string {
    const occupiedIds = new Set(events.map(({ id }) => id));
    let candidate = `event-${eventSequence++}`;
    while (occupiedIds.has(candidate)) {
      candidate = `event-${eventSequence++}`;
    }
    return candidate;
  }

  function createAssetKey(cardId: string, updatedAt: string): string {
    return `${cardId}-${updatedAt}`.replace(/[^a-zA-Z0-9_-]/g, "_");
  }

  return {
    createDraft(): string {
      const flow = options.flowStore.getState();
      if (!flow.croppedImageUri || !flow.setup) {
        throw new Error("Crop and measure setup are required before editing");
      }

      const timestamp = options.now();
      const card: MeasureCard = {
        id: options.createId(),
        title: flow.setup.title,
        croppedImageUri: flow.croppedImageUri,
        bpm: flow.setup.bpm,
        timeSignature: { ...flow.setup.timeSignature },
        countMode: flow.setup.countMode,
        rhythmEvents: [],
        instrumentMode: "melodic",
        practiceSettings: {
          countInBars: 1,
          repeatCount: 4,
          voiceCountEnabled: true,
          rhythmVoiceEnabled: flow.setup.countMode !== "number",
          clickEnabled: true,
          percussionEnabled: false,
          startBpm: flow.setup.bpm,
          targetBpm: flow.setup.bpm,
          bpmStep: 5,
        },
        createdAt: timestamp,
        updatedAt: timestamp,
      };

      undoStack.length = 0;
      redoStack.length = 0;
      options.editorStore.getState().openDraft(card);
      return card.id;
    },
    insertAt(
      _startTick: number,
      _type: RhythmEventType,
      _durationTicks: number,
    ): boolean {
      const draft = currentDraft();
      const result = insertRhythmEvent(
        draft.rhythmEvents,
        {
          id: nextEventId(draft.rhythmEvents),
          type: _type,
          durationTicks: _durationTicks,
          startTick: _startTick,
          accent: _startTick === 0,
          percussionSound: "stick",
        },
        draft.timeSignature,
      );
      if (!result.ok) return false;
      replaceAfterEdit(result.events);
      return true;
    },
    fillRemainingWithRests(): boolean {
      const draft = currentDraft();
      const result = fillRemainingWithRest(
        draft.rhythmEvents,
        draft.timeSignature,
      );
      if (!result.ok) return false;
      replaceAfterEdit(result.events);
      return true;
    },
    move(eventId: string, startTick: number): boolean {
      const draft = currentDraft();
      const result = moveRhythmEvent(
        draft.rhythmEvents,
        eventId,
        startTick,
        draft.timeSignature,
      );
      if (!result.ok) return false;
      replaceAfterEdit(result.events);
      return true;
    },
    remove(eventId: string): boolean {
      const draft = currentDraft();
      if (!draft.rhythmEvents.some(({ id }) => id === eventId)) return false;
      replaceAfterEdit(draft.rhythmEvents.filter(({ id }) => id !== eventId));
      return true;
    },
    undo(): boolean {
      const previous = undoStack.pop();
      if (!previous) return false;
      const current = currentDraft();
      redoStack.push(cloneEvents(current.rhythmEvents));
      options.editorStore.getState().replaceEvents(previous);
      return true;
    },
    redo(): boolean {
      const next = redoStack.pop();
      if (!next) return false;
      const current = currentDraft();
      undoStack.push(cloneEvents(current.rhythmEvents));
      options.editorStore.getState().replaceEvents(next);
      return true;
    },
    async save(): Promise<MeasureCard> {
      const draft = currentDraft();
      if (options.editorStore.getState().validation?.status !== "valid") {
        throw new Error("A complete valid measure is required before save");
      }
      const updatedAt = options.now();
      const previous = await options.cards.getById(draft.id);
      const persistedImage = await imageAssets.persist(
        draft.croppedImageUri,
        createAssetKey(draft.id, updatedAt),
      );
      const saved = {
        ...draft,
        croppedImageUri: persistedImage.uri,
        updatedAt,
      };
      try {
        await options.cards.save(saved);
      } catch (cause) {
        if (persistedImage.created) {
          try {
            await imageAssets.remove(persistedImage.uri);
          } catch {
            // Preserve the original repository failure for the retry UI.
          }
        }
        throw cause;
      }
      options.editorStore.getState().markSaved(saved);
      if (previous && previous.croppedImageUri !== saved.croppedImageUri) {
        // The card transaction is already committed. A stale owned image is
        // safer than making the successfully saved card appear to have failed.
        try {
          await imageAssets.remove(previous.croppedImageUri);
        } catch {}
      }
      return saved;
    },
    async open(cardId: string): Promise<MeasureCard | null> {
      const card = await options.cards.getById(cardId);
      if (!card) return null;
      undoStack.length = 0;
      redoStack.length = 0;
      options.editorStore.getState().open(card);
      return card;
    },
    async delete(cardId: string): Promise<boolean> {
      const card = await options.cards.getById(cardId);
      if (!card) return false;
      const removed = await options.cards.remove(cardId);
      if (!removed) return false;
      await imageAssets.remove(card.croppedImageUri);
      return true;
    },
  };
}
