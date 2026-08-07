import { createTimeSignature, type CountMode } from "@hanmadi/domain";
import { useState } from "react";

import { useAppContainer } from "../../app/AppContainerProvider";
import type { MeasureSetupViewModel } from "./viewModel";

export type UseMeasureSetupViewModelOptions = {
  readonly onContinue: (draftId: string) => void;
};

export function useMeasureSetupViewModel(
  options: UseMeasureSetupViewModelOptions,
): MeasureSetupViewModel {
  const { practiceFlowStore, practiceSession } = useAppContainer();
  const [bpm, setBpm] = useState(80);
  const [timeSignature, setTimeSignature] = useState(() =>
    createTimeSignature(4, 4),
  );
  const [countMode, setCountMode] = useState<CountMode>("number");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  return {
    title: "새 마디",
    bpm,
    meterLabel: `${timeSignature.numerator}/${timeSignature.denominator}`,
    countMode,
    errorMessage,
    decrementBpm: () => setBpm((value) => Math.max(30, value - 1)),
    incrementBpm: () => setBpm((value) => Math.min(300, value + 1)),
    selectTimeSignature: (numerator, denominator) => {
      setTimeSignature(createTimeSignature(numerator, denominator));
    },
    selectCountMode: setCountMode,
    continueToEditor: () => {
      try {
        practiceFlowStore.getState().completeSetup({
          title: "새 마디",
          bpm,
          timeSignature,
          countMode,
        });
        const draftId = practiceSession.createDraft();
        setErrorMessage(null);
        options.onContinue(draftId);
      } catch (cause) {
        setErrorMessage(
          cause instanceof Error
            ? cause.message
            : "설정을 저장하지 못했습니다.",
        );
      }
    },
  };
}
