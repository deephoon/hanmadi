import {
  validateMeasure,
  type MeasureCard,
  type MeasureValidation,
  type RhythmEvent,
} from "@hanmadi/domain";
import { createStore } from "zustand/vanilla";

function cloneCard(card: MeasureCard): MeasureCard {
  return {
    ...card,
    timeSignature: { ...card.timeSignature },
    rhythmEvents: card.rhythmEvents.map((event) => ({ ...event })),
    practiceSettings: { ...card.practiceSettings },
  };
}

export type RhythmEditorState = {
  readonly persistedBaseline: MeasureCard | null;
  readonly draft: MeasureCard | null;
  readonly validation: MeasureValidation | null;
  readonly isDirty: boolean;
  open(card: MeasureCard): void;
  openDraft(card: MeasureCard): void;
  replaceEvents(events: readonly RhythmEvent[]): void;
  markSaved(card: MeasureCard): void;
  discard(): void;
};

export function createRhythmEditorStore() {
  return createStore<RhythmEditorState>()((set, get) => ({
    persistedBaseline: null,
    draft: null,
    validation: null,
    isDirty: false,
    open: (card) => {
      const baseline = cloneCard(card);
      const draft = cloneCard(card);
      set({
        persistedBaseline: baseline,
        draft,
        validation: validateMeasure(draft.rhythmEvents, draft.timeSignature),
        isDirty: false,
      });
    },
    openDraft: (card) => {
      const draft = cloneCard(card);
      set({
        persistedBaseline: null,
        draft,
        validation: validateMeasure(draft.rhythmEvents, draft.timeSignature),
        isDirty: true,
      });
    },
    replaceEvents: (events) => {
      const draft = get().draft;
      if (!draft) throw new Error("Editor draft is not open");
      const nextDraft: MeasureCard = {
        ...draft,
        rhythmEvents: events.map((event) => ({ ...event })),
      };
      set({
        draft: nextDraft,
        validation: validateMeasure(
          nextDraft.rhythmEvents,
          nextDraft.timeSignature,
        ),
        isDirty: true,
      });
    },
    markSaved: (card) => {
      const baseline = cloneCard(card);
      set({
        persistedBaseline: baseline,
        draft: cloneCard(card),
        validation: validateMeasure(card.rhythmEvents, card.timeSignature),
        isDirty: false,
      });
    },
    discard: () => {
      const baseline = get().persistedBaseline;
      if (!baseline) {
        set({ draft: null, validation: null, isDirty: false });
        return;
      }
      const draft = cloneCard(baseline);
      set({
        draft,
        validation: validateMeasure(draft.rhythmEvents, draft.timeSignature),
        isDirty: false,
      });
    },
  }));
}

export type ReturnTypeOfCreateRhythmEditorStore = ReturnType<
  typeof createRhythmEditorStore
>;
