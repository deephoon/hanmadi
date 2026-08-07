import { act, renderHook } from "@testing-library/react-native";
import { describe, expect, it, jest } from "@jest/globals";
import React from "react";

import { AppContainerProvider } from "../../app/AppContainerProvider";
import { createAppContainer } from "../../app/createAppContainer";
import {
  ImageWorkflowError,
  InMemoryImageWorkflowGateway,
} from "../../application/image/ImageWorkflowGateway";
import { useScoreCaptureViewModel } from "./useScoreCaptureViewModel";

describe("useScoreCaptureViewModel", () => {
  it("records the selected source and advances to crop", async () => {
    const onSelected = jest.fn();
    const container = createAppContainer({
      mode: "mock",
      images: new InMemoryImageWorkflowGateway({
        capturedImageUri: "file:///captured.jpg",
      }),
    });
    const { result } = await renderHook(
      () => useScoreCaptureViewModel({ onSelected, onCancel: jest.fn() }),
      { wrapper: wrapperFor(container) },
    );

    await act(async () => result.current.capture());

    expect(container.practiceFlowStore.getState().sourceImageUri).toBe(
      "file:///captured.jpg",
    );
    expect(onSelected).toHaveBeenCalledWith("file:///captured.jpg");
  });

  it("surfaces a permanently blocked camera permission", async () => {
    const container = createAppContainer({
      mode: "mock",
      images: {
        capture: async () => {
          throw new ImageWorkflowError(
            "camera-permission-denied",
            "카메라 권한이 필요합니다.",
            false,
          );
        },
        chooseFromLibrary: async () => ({ uri: "file:///library.jpg" }),
        crop: async ({ sourceUri }) => ({ uri: sourceUri }),
      },
    });
    const { result } = await renderHook(
      () =>
        useScoreCaptureViewModel({
          onSelected: jest.fn(),
          onCancel: jest.fn(),
        }),
      { wrapper: wrapperFor(container) },
    );

    await act(async () => result.current.capture());

    expect(result.current.status).toBe("permission-blocked");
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
