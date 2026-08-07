import { createStore } from "zustand/vanilla";

export type PlaybackViewStatus =
  | "idle"
  | "preparing"
  | "ready"
  | "playing"
  | "paused"
  | "suspended"
  | "stopped"
  | "error";

export type PlaybackError = {
  readonly code:
    "initialization-failed" | "native-unavailable" | "invalid-state";
  readonly message: string;
};

export type PlaybackStoreState = {
  readonly status: PlaybackViewStatus;
  readonly isPlaying: boolean;
  readonly error: PlaybackError | null;
  beginPreparing(): void;
  markReady(): void;
  markPlaying(): void;
  markPaused(): void;
  markSuspended(): void;
  markStopped(): void;
  fail(code: PlaybackError["code"], message: string): void;
  reset(): void;
};

export function createPlaybackStore() {
  return createStore<PlaybackStoreState>()((set) => ({
    status: "idle",
    isPlaying: false,
    error: null,
    beginPreparing: () =>
      set({ status: "preparing", isPlaying: false, error: null }),
    markReady: () => set({ status: "ready", isPlaying: false, error: null }),
    markPlaying: () => set({ status: "playing", isPlaying: true, error: null }),
    markPaused: () => set({ status: "paused", isPlaying: false }),
    markSuspended: () => set({ status: "suspended", isPlaying: false }),
    markStopped: () => set({ status: "stopped", isPlaying: false }),
    fail: (code, message) =>
      set({ status: "error", isPlaying: false, error: { code, message } }),
    reset: () => set({ status: "idle", isPlaying: false, error: null }),
  }));
}
