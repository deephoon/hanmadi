import { act, renderHook, waitFor } from "@testing-library/react-native";
import { describe, expect, it } from "@jest/globals";
import React from "react";

import { AppContainerProvider } from "../../app/AppContainerProvider";
import { createAppContainer } from "../../app/createAppContainer";
import type { ScreenAwakeGateway } from "../../application/settings/ScreenAwakeGateway";
import { useSettingsViewModel } from "./useSettingsViewModel";

class TrackingScreenAwakeGateway implements ScreenAwakeGateway {
  readonly values: boolean[] = [];

  async setEnabled(enabled: boolean): Promise<void> {
    this.values.push(enabled);
  }
}

describe("useSettingsViewModel", () => {
  it("loads and persists device settings through application ports", async () => {
    const screenAwake = new TrackingScreenAwakeGateway();
    const container = createAppContainer({ mode: "mock", screenAwake });
    container.settings.set("metronome.bpm", 90);
    container.settings.set("tuner.referenceA4Hz", 442);
    container.settings.set("display.keepAwake", false);

    const { result } = await renderHook(() => useSettingsViewModel(), {
      wrapper: ({ children }) => (
        <AppContainerProvider container={container}>
          {children}
        </AppContainerProvider>
      ),
    });

    expect(result.current.defaultBpm).toBe(90);
    expect(result.current.referenceA4Hz).toBe(442);

    await act(async () => result.current.incrementDefaultBpm());
    await act(async () => result.current.decrementReference());
    await act(async () => result.current.toggleKeepScreenAwake());

    expect(container.settings.get("metronome.bpm")).toBe(91);
    expect(container.settings.get("tuner.referenceA4Hz")).toBe(441);
    await waitFor(() => expect(result.current.keepScreenAwake).toBe(true));
    expect(container.settings.get("display.keepAwake")).toBe(true);
    expect(screenAwake.values.at(-1)).toBe(true);
  });
});
