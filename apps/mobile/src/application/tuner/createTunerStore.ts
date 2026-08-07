import type { PitchSample } from "@hanmadi/audio-contracts";
import { createStore } from "zustand/vanilla";

export type TunerViewStatus =
  | "idle"
  | "preparing"
  | "listening-no-input"
  | "listening-unstable"
  | "listening-stable"
  | "interrupted"
  | "denied"
  | "error";

export type TunerStoreState = {
  readonly status: TunerViewStatus;
  readonly latestSample: PitchSample | null;
  readonly errorMessage: string | null;
  beginPreparing(): void;
  startListening(): void;
  receivePitch(sample: PitchSample): void;
  markInterrupted(): void;
  markDenied(): void;
  fail(message: string): void;
  stop(): void;
};

export function createTunerStore() {
  return createStore<TunerStoreState>()((set) => ({
    status: "idle",
    latestSample: null,
    errorMessage: null,
    beginPreparing: () =>
      set({ status: "preparing", latestSample: null, errorMessage: null }),
    startListening: () =>
      set({
        status: "listening-no-input",
        latestSample: null,
        errorMessage: null,
      }),
    receivePitch: (sample) =>
      set({
        status:
          sample.confidence >= 0.8 ? "listening-stable" : "listening-unstable",
        latestSample: { ...sample },
        errorMessage: null,
      }),
    markInterrupted: () => set({ status: "interrupted", latestSample: null }),
    markDenied: () => set({ status: "denied", latestSample: null }),
    fail: (message) =>
      set({ status: "error", latestSample: null, errorMessage: message }),
    stop: () => set({ status: "idle", latestSample: null, errorMessage: null }),
  }));
}
