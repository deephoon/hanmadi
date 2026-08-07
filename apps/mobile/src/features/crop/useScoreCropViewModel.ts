import { useState } from "react";

import { useAppContainer } from "../../app/AppContainerProvider";
import type { ScoreCropViewModel } from "./viewModel";

export type UseScoreCropViewModelOptions = {
  readonly sourceUri: string;
  readonly onConfirmed: (croppedUri: string) => void;
  readonly onCancel: () => void;
};

export function useScoreCropViewModel(
  options: UseScoreCropViewModelOptions,
): ScoreCropViewModel {
  const { images, practiceFlowStore } = useAppContainer();
  const [rotationDegrees, setRotationDegrees] =
    useState<ScoreCropViewModel["rotationDegrees"]>(0);
  const [status, setStatus] = useState<ScoreCropViewModel["status"]>("ready");
  const [message, setMessage] = useState<string | null>(
    "이미지를 확인하고 필요한 경우 회전해주세요.",
  );

  async function confirm(): Promise<void> {
    setStatus("processing");
    setMessage("이미지를 저장하는 중입니다.");
    try {
      const cropped = await images.crop({
        sourceUri: options.sourceUri,
        rotationDegrees,
      });
      practiceFlowStore.getState().completeCrop(cropped.uri);
      setStatus("ready");
      setMessage(null);
      options.onConfirmed(cropped.uri);
    } catch (cause) {
      const errorMessage =
        cause instanceof Error ? cause.message : "이미지를 자르지 못했습니다.";
      practiceFlowStore.getState().failCrop(errorMessage);
      setStatus("error");
      setMessage(errorMessage);
    }
  }

  return {
    imageUri: options.sourceUri,
    status,
    rotationDegrees,
    message,
    rotate: () => {
      setRotationDegrees((value) =>
        value === 270 ? 0 : ((value + 90) as 90 | 180 | 270),
      );
    },
    retry: confirm,
    confirm,
    cancel: options.onCancel,
  };
}
