import type { CountMode, TimeSignature } from "@hanmadi/domain";
import { createStore } from "zustand/vanilla";

export type PracticeFlowStep =
  "capture" | "crop" | "setup" | "editor" | "player";

export type MeasureSetupDraft = {
  readonly title: string;
  readonly bpm: number;
  readonly timeSignature: TimeSignature;
  readonly countMode: CountMode;
};

export type PracticeFlowError = {
  readonly code: "crop-failed" | "source-unavailable";
  readonly message: string;
};

export type PracticeFlowState = {
  readonly step: PracticeFlowStep;
  readonly sourceImageUri: string | null;
  readonly croppedImageUri: string | null;
  readonly setup: MeasureSetupDraft | null;
  readonly error: PracticeFlowError | null;
  selectSource(uri: string): void;
  completeCrop(uri: string): void;
  failCrop(message: string): void;
  completeSetup(setup: MeasureSetupDraft): void;
  openPlayer(): void;
  reset(): void;
};

const initialState = {
  step: "capture" as const,
  sourceImageUri: null,
  croppedImageUri: null,
  setup: null,
  error: null,
};

export function createPracticeFlowStore() {
  return createStore<PracticeFlowState>()((set, get) => ({
    ...initialState,
    selectSource: (uri) => {
      if (uri.trim().length === 0)
        throw new Error("Source image URI is required");
      set({
        step: "crop",
        sourceImageUri: uri,
        croppedImageUri: null,
        setup: null,
        error: null,
      });
    },
    completeCrop: (uri) => {
      if (!get().sourceImageUri)
        throw new Error("Source image is required before crop");
      if (uri.trim().length === 0)
        throw new Error("Cropped image URI is required");
      set({ step: "setup", croppedImageUri: uri, error: null });
    },
    failCrop: (message) => {
      set({ error: { code: "crop-failed", message } });
    },
    completeSetup: (setup) => {
      if (!get().croppedImageUri)
        throw new Error("Crop must complete before setup");
      set({ step: "editor", setup: { ...setup }, error: null });
    },
    openPlayer: () => {
      if (!get().setup)
        throw new Error("Measure setup is required before practice");
      set({ step: "player" });
    },
    reset: () => set(initialState),
  }));
}

export type ReturnTypeOfCreatePracticeFlowStore = ReturnType<
  typeof createPracticeFlowStore
>;
