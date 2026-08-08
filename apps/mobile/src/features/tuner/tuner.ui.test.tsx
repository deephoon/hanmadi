import { MockNativeMetronome, MockNativeTuner } from "@hanmadi/audio-contracts";
import { act, renderHook, waitFor } from "@testing-library/react-native";
import { describe, expect, it } from "@jest/globals";
import React from "react";

import { AppContainerProvider } from "../../app/AppContainerProvider";
import { createAppContainer } from "../../app/createAppContainer";
import { useTunerViewModel } from "./useTunerViewModel";

describe("useTunerViewModel", () => {
  it("starts only after permission and renders native pitch telemetry", async () => {
    const tuner = new MockNativeTuner();
    const base = createAppContainer({ mode: "mock" });
    const container = {
      ...base,
      audio: {
        status: "ready" as const,
        adapters: {
          metronome: new MockNativeMetronome(),
          tuner,
          engine: "mock" as const,
          isMock: true,
        },
      },
    };
    const { result } = await renderHook(() => useTunerViewModel(), {
      wrapper: ({ children }) => (
        <AppContainerProvider container={container}>
          {children}
        </AppContainerProvider>
      ),
    });

    await act(async () => result.current.start());
    await waitFor(() =>
      expect({
        status: result.current.status,
        message: result.current.message,
      }).toEqual({
        status: "listening-no-input",
        message: "악기 소리를 내주세요.",
      }),
    );

    await act(async () =>
      tuner.emitPitch({
        frequencyHz: 440,
        noteName: "A4",
        cents: 0,
        confidence: 0.95,
        inputLevel: 0.4,
        nativeTimestampSeconds: 1,
      }),
    );

    expect(result.current.status).toBe("listening-stable");
    expect(result.current.noteName).toBe("A4");
    expect(result.current.frequencyHz).toBe(440);
    expect(result.current.cents).toBe(0);

    await act(async () => result.current.stop());
    expect(result.current.status).toBe("idle");
  });
});
