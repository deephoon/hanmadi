import type { RhythmEventType } from "@hanmadi/domain";
import { useState } from "react";
import { useStore } from "zustand";

import { useAppContainer } from "../../app/AppContainerProvider";
import type { RhythmEditorViewModel } from "./viewModel";

export type UseRhythmEditorViewModelOptions = {
  readonly onSaved: (cardId: string) => void;
};

export function useRhythmEditorViewModel(
  options: UseRhythmEditorViewModelOptions,
): RhythmEditorViewModel {
  const { editorStore, practiceSession } = useAppContainer();
  const draft = useStore(editorStore, (state) => state.draft);
  const validation = useStore(editorStore, (state) => state.validation);
  const [selectedTick, setSelectedTick] = useState(0);
  const [selectedTokenId, setSelectedTokenId] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  if (!draft || !validation) {
    throw new Error("Editor draft is not open");
  }
  const activeDraft = draft;

  const status =
    validation.status === "invalid" ? ("error" as const) : validation.status;
  const statusMessage = errorMessage ?? messageForStatus(status);

  function insertSelected(type: RhythmEventType, durationTicks: number): void {
    const inserted = practiceSession.insertAt(
      selectedTick,
      type,
      durationTicks,
    );
    if (!inserted) {
      setErrorMessage("선택한 위치에는 리듬을 추가할 수 없습니다.");
      return;
    }
    setErrorMessage(null);
    setSelectedTick(
      Math.min(
        selectedTick + durationTicks,
        activeDraft.timeSignature.totalMeasureTicks,
      ),
    );
  }

  return {
    croppedImageUri: activeDraft.croppedImageUri,
    meterLabel: `${activeDraft.timeSignature.numerator}/${activeDraft.timeSignature.denominator}`,
    capacityTicks: validation.capacityTicks,
    ticksPerBeat: activeDraft.timeSignature.ticksPerBeat,
    remainingTicks: validation.remainingTicks,
    status,
    statusMessage,
    tokens: activeDraft.rhythmEvents.map((event) => ({
      id: event.id,
      type: event.type,
      durationTicks: event.durationTicks,
      startTick: event.startTick,
      label: `${event.durationTicks} tick ${event.type === "note" ? "음표" : "쉼표"}`,
      isAccent: event.accent,
    })),
    selectedTokenId,
    isSaving,
    fillRemainingWithRest: () => {
      if (!practiceSession.fillRemainingWithRests()) {
        setErrorMessage("남은 공간을 쉼표로 채울 수 없습니다.");
        return;
      }
      setErrorMessage(null);
    },
    addQuarterNote: () => insertSelected("note", 240),
    selectEmptyTick: (startTick) => {
      setSelectedTick(startTick);
      setSelectedTokenId(null);
    },
    selectToken: setSelectedTokenId,
    insertSelected,
    moveToken: (id, startTick) => {
      if (!practiceSession.move(id, startTick)) {
        setErrorMessage("해당 위치로 옮길 수 없습니다.");
        return;
      }
      setErrorMessage(null);
    },
    deleteSelected: () => {
      if (!selectedTokenId) return;
      practiceSession.remove(selectedTokenId);
      setSelectedTokenId(null);
    },
    undo: () => {
      practiceSession.undo();
      setSelectedTokenId(null);
    },
    redo: () => {
      practiceSession.redo();
      setSelectedTokenId(null);
    },
    save: async () => {
      setIsSaving(true);
      try {
        const saved = await practiceSession.save();
        setErrorMessage(null);
        options.onSaved(saved.id);
      } catch (cause) {
        setErrorMessage(
          cause instanceof Error ? cause.message : "저장하지 못했습니다.",
        );
      } finally {
        setIsSaving(false);
      }
    },
    preview: () => undefined,
  };
}

function messageForStatus(status: RhythmEditorViewModel["status"]): string {
  if (status === "valid") return "마디가 완성되었습니다.";
  if (status === "incomplete") return "마디를 채워주세요.";
  if (status === "overflow") return "마디 길이를 초과했습니다.";
  if (status === "overlap") return "리듬이 서로 겹칩니다.";
  return "리듬을 확인해주세요.";
}
