import { useNavigation, usePreventRemove } from "@react-navigation/native";
import { Alert } from "react-native";
import { useStore } from "zustand";

import { useAppContainer } from "../../app/AppContainerProvider";
import { ErrorState } from "../../components";
import { RhythmEditorScreen } from "./RhythmEditorScreen";
import { useRhythmEditorViewModel } from "./useRhythmEditorViewModel";

export type ConnectedRhythmEditorScreenProps = {
  readonly onSaved: (cardId: string) => void;
};

export function ConnectedRhythmEditorScreen({
  onSaved,
}: ConnectedRhythmEditorScreenProps) {
  const { editorStore } = useAppContainer();
  const hasDraft = useStore(editorStore, (state) => state.draft !== null);

  return hasDraft ? (
    <OpenRhythmEditor onSaved={onSaved} />
  ) : (
    <ErrorState
      title="편집할 마디가 없습니다"
      message="악보를 선택하고 연습 설정을 먼저 완료해주세요."
    />
  );
}

function OpenRhythmEditor({ onSaved }: ConnectedRhythmEditorScreenProps) {
  const navigation = useNavigation();
  const { editorStore } = useAppContainer();
  const isDirty = useStore(editorStore, (state) => state.isDirty);

  usePreventRemove(isDirty, ({ data }) => {
    Alert.alert(
      "편집 내용을 버릴까요?",
      "저장하지 않은 리듬은 복구할 수 없습니다.",
      [
        { text: "계속 편집", style: "cancel" },
        {
          text: "나가기",
          style: "destructive",
          onPress: () => {
            editorStore.getState().discard();
            navigation.dispatch(data.action);
          },
        },
      ],
    );
  });

  return (
    <RhythmEditorScreen viewModel={useRhythmEditorViewModel({ onSaved })} />
  );
}
