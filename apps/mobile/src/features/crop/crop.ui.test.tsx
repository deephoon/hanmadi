import { act, renderHook } from "@testing-library/react-native";
import { describe, expect, it, jest } from "@jest/globals";
import React from "react";

import { AppContainerProvider } from "../../app/AppContainerProvider";
import { createAppContainer } from "../../app/createAppContainer";
import { InMemoryImageWorkflowGateway } from "../../application/image/ImageWorkflowGateway";
import { useScoreCropViewModel } from "./useScoreCropViewModel";

describe("useScoreCropViewModel", () => {
  it("rotates and confirms an app-managed cropped image", async () => {
    const onConfirmed = jest.fn();
    const container = createAppContainer({
      mode: "mock",
      images: new InMemoryImageWorkflowGateway({
        croppedImageUri: "file:///cropped.jpg",
      }),
    });
    container.practiceFlowStore.getState().selectSource("file:///source.jpg");

    const { result } = await renderHook(
      () =>
        useScoreCropViewModel({
          sourceUri: "file:///source.jpg",
          onConfirmed,
          onCancel: jest.fn(),
        }),
      { wrapper: wrapperFor(container) },
    );

    await act(async () => result.current.rotate());
    expect(result.current.rotationDegrees).toBe(90);
    await act(async () => result.current.confirm());

    expect(container.practiceFlowStore.getState().croppedImageUri).toBe(
      "file:///cropped.jpg",
    );
    expect(onConfirmed).toHaveBeenCalledWith("file:///cropped.jpg");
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
