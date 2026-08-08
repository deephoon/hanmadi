import { MockNativeMetronome, MockNativeTuner } from "@hanmadi/audio-contracts";
import { describe, expect, it } from "vitest";

import { InMemorySettingsStore } from "../infrastructure/settings/InMemorySettingsStore";
import { InMemoryMeasureCardRepository } from "../infrastructure/storage/InMemoryMeasureCardRepository";
import type { NativeAudioBindings } from "../native/adapters/createNativeAudioAdapters";
import { resolveAudioMode } from "./audioMode";
import { createAppContainer } from "./createAppContainer";

const emptyBindings: NativeAudioBindings = { metronome: null, tuner: null };

describe("audio mode resolution", () => {
  it("only selects deterministic mocks when the flag says so explicitly", () => {
    expect(resolveAudioMode("mock")).toBe("mock");
  });

  it("defaults to the automatic engine for a missing, empty, or unknown flag", () => {
    expect(resolveAudioMode(undefined)).toBe("auto");
    expect(resolveAudioMode("")).toBe("auto");
    expect(resolveAudioMode("Mock")).toBe("auto");
    expect(resolveAudioMode("preview")).toBe("auto");
  });
});

describe("app container audio resolution", () => {
  it("reports unavailable instead of falling back to mocks when no native module is linked", () => {
    const container = createAppContainer({
      mode: "auto",
      bindings: emptyBindings,
      settings: new InMemorySettingsStore(),
    });

    expect(container.audio.status).toBe("unavailable");
    if (container.audio.status !== "unavailable") return;
    expect(container.audio.reason).toMatch(/metronome/i);
  });

  it("uses the device engine when no Turbo Module is linked but one is offered", () => {
    const container = createAppContainer({
      mode: "auto",
      bindings: emptyBindings,
      createDeviceAudio: () => ({
        metronome: new MockNativeMetronome(),
        tuner: new MockNativeTuner(),
      }),
      settings: new InMemorySettingsStore(),
    });

    expect(container.audio.status).toBe("ready");
    if (container.audio.status !== "ready") return;
    expect(container.audio.adapters.engine).toBe("device");
    expect(container.audio.adapters.isMock).toBe(false);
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
      mode: "auto",
      bindings: emptyBindings,
      settings: new InMemorySettingsStore(),
    });

    expect(container.playbackStore.getState()).toMatchObject({
      status: "idle",
      isPlaying: false,
      error: null,
    });
  });

  it("composes one shared practice flow, editor, and card repository", () => {
    const cards = new InMemoryMeasureCardRepository();
    const container = createAppContainer({
      mode: "mock",
      cards,
      createId: () => "card-1",
      now: () => "2026-08-07T00:00:00.000Z",
    });

    container.practiceFlowStore.getState().selectSource("file:///source.jpg");
    container.practiceFlowStore.getState().completeCrop("file:///cropped.jpg");

    expect(container.cards).toBe(cards);
    expect(container.practiceSession).toBeTruthy();
    expect(container.editorStore.getState().draft).toBeNull();
  });
});
