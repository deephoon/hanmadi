import { MockNativeMetronome, MockNativeTuner } from "@hanmadi/audio-contracts";
import {
  act,
  render,
  renderHook,
  screen,
  waitFor,
} from "@testing-library/react-native";
import { describe, expect, it, jest } from "@jest/globals";
import React from "react";

import { AppContainerProvider } from "../../app/AppContainerProvider";
import {
  createAppContainer,
  type AppContainer,
} from "../../app/createAppContainer";
import { createPlaybackStore } from "../../application/playback/createPlaybackStore";
import { InMemorySettingsStore } from "../../infrastructure/settings/InMemorySettingsStore";
import { MetronomeScreen } from "./MetronomeScreen";
import { useMetronomeViewModel } from "./useMetronomeViewModel";
import { AUDIO_UNAVAILABLE_MESSAGE } from "../audioMessages";

type TestSetup = {
  readonly container: AppContainer;
  readonly metronome: MockNativeMetronome;
};

function createReadySetup(): TestSetup {
  const metronome = new MockNativeMetronome();
  const container = createAppContainer({ mode: "mock" });
  return {
    metronome,
    container: {
      ...container,
      audio: {
        status: "ready",
        adapters: {
          metronome,
          tuner: new MockNativeTuner(),
          engine: "mock" as const,
          isMock: true,
        },
      },
      settings: new InMemorySettingsStore(),
      playbackStore: createPlaybackStore(),
    },
  };
}

function createUnavailableSetup(): AppContainer {
  const container = createAppContainer({ mode: "auto" });
  return {
    ...container,
    audio: {
      status: "unavailable",
      reason: "The native metronome module is not linked in this build",
    },
  };
}

function wrapperFor(container: AppContainer) {
  return function Wrapper({ children }: { children: React.ReactNode }) {
    return (
      <AppContainerProvider container={container}>
        {children}
      </AppContainerProvider>
    );
  };
}

describe("useMetronomeViewModel", () => {
  it("derives beat count and accents from the domain time signature", async () => {
    const { container } = createReadySetup();
    const { result } = await renderHook(() => useMetronomeViewModel(), {
      wrapper: wrapperFor(container),
    });

    expect(result.current.meterLabel).toBe("4/4");
    expect(result.current.beatCount).toBe(4);
    expect(result.current.accentIndices).toEqual([0]);
  });

  it("prepares the engine and only then reports a startable state", async () => {
    const { container, metronome } = createReadySetup();
    const { result } = await renderHook(() => useMetronomeViewModel(), {
      wrapper: wrapperFor(container),
    });

    await waitFor(() =>
      expect(container.playbackStore.getState().status).toBe("ready"),
    );

    await act(async () => result.current.togglePlayback());

    await expect(metronome.getPlaybackState()).resolves.toMatchObject({
      status: "playing",
      bpm: 80,
    });
    expect(result.current.status).toBe("playing");
  });

  it("pauses and resumes without restarting the scheduler", async () => {
    const { container, metronome } = createReadySetup();
    const { result } = await renderHook(() => useMetronomeViewModel(), {
      wrapper: wrapperFor(container),
    });
    await waitFor(() =>
      expect(container.playbackStore.getState().status).toBe("ready"),
    );

    await act(async () => result.current.togglePlayback());
    await act(async () => result.current.togglePlayback());
    expect(result.current.status).toBe("paused");

    await act(async () => result.current.togglePlayback());
    expect(result.current.status).toBe("playing");
    await expect(metronome.getPlaybackState()).resolves.toMatchObject({
      status: "playing",
    });
  });

  it("applies a tempo change through updateBpm instead of a restart", async () => {
    const { container, metronome } = createReadySetup();
    const updateBpm = jest.spyOn(metronome, "updateBpm");
    const start = jest.spyOn(metronome, "start");

    const { result } = await renderHook(() => useMetronomeViewModel(), {
      wrapper: wrapperFor(container),
    });
    await waitFor(() =>
      expect(container.playbackStore.getState().status).toBe("ready"),
    );

    await act(async () => result.current.togglePlayback());
    expect(start).toHaveBeenCalledTimes(1);

    await act(async () => result.current.incrementBpm());

    expect(result.current.bpm).toBe(81);
    expect(updateBpm).toHaveBeenCalledWith(81);
    expect(start).toHaveBeenCalledTimes(1);
    expect(container.settings.get("metronome.bpm")).toBe(81);
  });

  it("clamps tempo to the range the audio contract accepts", async () => {
    const { container } = createReadySetup();
    container.settings.set("metronome.bpm", 30);

    const { result } = await renderHook(() => useMetronomeViewModel(), {
      wrapper: wrapperFor(container),
    });

    expect(result.current.bpm).toBe(30);
    await act(async () => result.current.decrementBpm());
    expect(result.current.bpm).toBe(30);
  });

  it("stops updating beat telemetry once the screen unmounts", async () => {
    const { container, metronome } = createReadySetup();
    const { result, unmount } = await renderHook(
      () => useMetronomeViewModel(),
      {
        wrapper: wrapperFor(container),
      },
    );
    await waitFor(() =>
      expect(container.playbackStore.getState().status).toBe("ready"),
    );
    await act(async () => result.current.togglePlayback());

    await act(async () =>
      metronome.emitBeat({
        sequence: 0,
        beatIndex: 2,
        subdivisionIndex: 0,
        nativeTimestampSeconds: 0,
        samplePosition: 0,
      }),
    );
    expect(result.current.currentBeatIndex).toBe(2);

    const beatIndexBeforeUnmount = result.current.currentBeatIndex;
    await unmount();

    // Leaving the screen must stop the engine rather than leave it running.
    await expect(metronome.getPlaybackState()).resolves.toMatchObject({
      status: "stopped",
    });

    // A late native callback on a restarted engine must not reach the unmounted
    // screen: the subscription was removed, not merely ignored.
    metronome.start({
      bpm: 80,
      numerator: 4,
      denominator: 4,
      subdivision: 1,
      accents: [1, 0, 0, 0],
      countMode: "click",
      soundId: "stick",
    });
    await act(async () =>
      metronome.emitBeat({
        sequence: 1,
        beatIndex: 3,
        subdivisionIndex: 0,
        nativeTimestampSeconds: 0,
        samplePosition: 0,
      }),
    );
    expect(result.current.currentBeatIndex).toBe(beatIndexBeforeUnmount);
  });

  it("never claims playback when no native module is linked", async () => {
    const container = createUnavailableSetup();
    const { result } = await renderHook(() => useMetronomeViewModel(), {
      wrapper: wrapperFor(container),
    });

    await waitFor(() => expect(result.current.status).toBe("error"));
    // Users see product copy, never the engine's developer message.
    expect(result.current.message).toBe(AUDIO_UNAVAILABLE_MESSAGE);

    await act(async () => result.current.togglePlayback());
    expect(result.current.status).toBe("error");
    expect(result.current.currentBeatIndex).toBeNull();
  });
});

describe("MetronomeScreen wiring", () => {
  it("offers retry instead of a play control when audio is unavailable", async () => {
    const container = createUnavailableSetup();

    await render(
      <AppContainerProvider container={container}>
        <ConnectedForTest />
      </AppContainerProvider>,
    );

    await waitFor(() =>
      expect(screen.getByRole("button", { name: "다시 시도" })).toBeTruthy(),
    );
    expect(screen.queryByRole("button", { name: "시작" })).toBeNull();
    expect(screen.queryByRole("button", { name: "일시정지" })).toBeNull();
  });
});

function ConnectedForTest() {
  return <MetronomeScreen viewModel={useMetronomeViewModel()} />;
}
