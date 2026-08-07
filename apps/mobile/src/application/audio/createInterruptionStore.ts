import { createStore } from "zustand/vanilla";

export type AudioInterruptionStatus = "active" | "interrupted";

export type InterruptionStoreState = {
  readonly status: AudioInterruptionStatus;
  readonly routeId: string | null;
  readonly reason: string | null;
  routeChanged(routeId: string): void;
  interruptionBegan(reason: string): void;
  interruptionEnded(): void;
  reset(): void;
};

export function createInterruptionStore() {
  return createStore<InterruptionStoreState>()((set) => ({
    status: "active",
    routeId: null,
    reason: null,
    routeChanged: (routeId) => set({ routeId }),
    interruptionBegan: (reason) => set({ status: "interrupted", reason }),
    interruptionEnded: () => set({ status: "active", reason: null }),
    reset: () => set({ status: "active", routeId: null, reason: null }),
  }));
}
