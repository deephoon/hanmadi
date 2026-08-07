import { describe, expect, it } from "vitest";

import { InMemorySettingsStore } from "../infrastructure/settings/InMemorySettingsStore";
import type { NativeAudioBindings } from "../native/adapters/createNativeAudioAdapters";
import { resolveAudioMode } from "./audioMode";
import { createAppContainer } from "./createAppContainer";

const emptyBindings: NativeAudioBindings = { metronome: null, tuner: null };

describe("audio mode resolution", () => {
  it("only selects deterministic mocks when the flag says so explicitly", () => {
    expect(resolveAudioMode("mock")).toBe("mock");
  });

  it("defaults to native for a missing, empty, or unknown flag", () => {
    expect(resolveAudioMode(undefined)).toBe("native");
    expect(resolveAudioMode("")).toBe("native");
    expect(resolveAudioMode("Mock")).toBe("native");
    expect(resolveAudioMode("preview")).toBe("native");
  });
});

describe("app container audio resolution", () => {
  it("reports unavailable instead of falling back to mocks when no native module is linked", () => {
    const container = createAppContainer({
      mode: "native",
      bindings: emptyBindings,
      settings: new InMemorySettingsStore(),
    });

    expect(container.audio.status).toBe("unavailable");
    if (container.audio.status !== "unavailable") return;
    expect(container.audio.reason).toMatch(/metronome/i);
  });

  it("exposes deterministic mocks as mocks, never as production adapters", () => {
    const container = createAppContainer({
      mode: "mock",
      bindings: emptyBindings,
      settings: new InMemorySettingsStore(),
    });

    expect(container.audio.status).toBe("ready");
    if (container.audio.status !== "ready") return;
    expect(container.audio.adapters.isMock).toBe(true);
  });

  it("starts in an idle playback state that does not claim audio is running", () => {
    const container = createAppContainer({
      mode: "native",
      bindings: emptyBindings,
      settings: new InMemorySettingsStore(),
    });

    expect(container.playbackStore.getState()).toMatchObject({
      status: "idle",
      isPlaying: false,
      error: null,
    });
  });
});
