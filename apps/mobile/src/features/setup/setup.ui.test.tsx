import { act, renderHook } from "@testing-library/react-native";
import { describe, expect, it, jest } from "@jest/globals";
import React from "react";

import { AppContainerProvider } from "../../app/AppContainerProvider";
import { createAppContainer } from "../../app/createAppContainer";
import { useMeasureSetupViewModel } from "./useMeasureSetupViewModel";

describe("useMeasureSetupViewModel", () => {
  it("creates a 3/4 editor draft and passes its id to navigation", async () => {
    const onContinue = jest.fn();
    const container = createAppContainer({
      mode: "mock",
      createId: () => "card-3-4",
      now: () => "2026-08-07T00:00:00.000Z",
    });
    container.practiceFlowStore.getState().selectSource("file:///source.jpg");
    container.practiceFlowStore.getState().completeCrop("file:///cropped.jpg");

    const { result } = await renderHook(
      () => useMeasureSetupViewModel({ onContinue }),
      { wrapper: wrapperFor(container) },
    );

    await act(async () => result.current.selectTimeSignature(3, 4));
    await act(async () => result.current.continueToEditor());

    expect(container.editorStore.getState().draft?.timeSignature).toMatchObject(
      { numerator: 3, denominator: 4, totalMeasureTicks: 720 },
    );
    expect(onContinue).toHaveBeenCalledWith("card-3-4");
  });
});

function wrapperFor(container: ReturnType<typeof createAppContainer>) {
  return function Wrapper({ children }: { children: React.ReactNode }) {
    return (
      <AppContainerProvider container={container}>
        {children}
      </AppContainerProvider>
    );
  };
}
