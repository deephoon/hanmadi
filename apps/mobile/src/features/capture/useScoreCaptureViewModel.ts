import { useState } from "react";
import { Linking } from "react-native";

import { useAppContainer } from "../../app/AppContainerProvider";
import { ImageWorkflowError } from "../../application/image/ImageWorkflowGateway";
import type { ScoreCaptureViewModel } from "./viewModel";

export type UseScoreCaptureViewModelOptions = {
  readonly onSelected: (sourceUri: string) => void;
  readonly onCancel: () => void;
};

export function useScoreCaptureViewModel(
  options: UseScoreCaptureViewModelOptions,
): ScoreCaptureViewModel {
  const { images, practiceFlowStore } = useAppContainer();
  const [status, setStatus] = useState<ScoreCaptureViewModel["status"]>("idle");
  const [message, setMessage] = useState<string | null>(null);

  async function selectSource(
    operation: () => Promise<{ readonly uri: string }>,
  ): Promise<void> {
    setStatus("capturing");
    setMessage(null);
    try {
      const asset = await operation();
      practiceFlowStore.getState().selectSource(asset.uri);
      setStatus("idle");
      options.onSelected(asset.uri);
    } catch (cause) {
      if (
        cause instanceof ImageWorkflowError &&
        (cause.code === "capture-cancelled" ||
          cause.code === "selection-cancelled")
      ) {
        setStatus("idle");
        return;
      }
      if (
        cause instanceof ImageWorkflowError &&
        (cause.code === "camera-permission-denied" ||
          cause.code === "library-permission-denied")
      ) {
        setStatus(
          cause.canAskAgain ? "permission-denied" : "permission-blocked",
        );
        setMessage(cause.message);
        return;
      }
      setStatus("error");
      setMessage(
        cause instanceof Error
          ? cause.message
          : "이미지를 선택하지 못했습니다.",
      );
    }
  }

  return {
    status,
    message,
    capture: () => selectSource(() => images.capture()),
    chooseFromLibrary: () => selectSource(() => images.chooseFromLibrary()),
    openSettings: () => {
      void Linking.openSettings();
    },
    cancel: () => {
      practiceFlowStore.getState().reset();
      options.onCancel();
    },
  };
}
