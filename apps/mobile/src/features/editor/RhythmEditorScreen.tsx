import { Text } from "react-native";

import {
  ActionButton,
  ScreenScaffold,
  StateMessage,
} from "../../components/primitives";
import {
  createRhythmEditorPreviewViewModel,
  type RhythmEditorViewModel,
} from "./viewModel";

export type RhythmEditorScreenProps = {
  readonly viewModel?: RhythmEditorViewModel;
};

export function RhythmEditorScreen({ viewModel }: RhythmEditorScreenProps) {
  const model = viewModel ?? createRhythmEditorPreviewViewModel();
  const status =
    model.status === "valid"
      ? "success"
      : model.status === "error"
        ? "error"
        : "warning";
  return (
    <ScreenScaffold title="리듬 만들기">
      <Text>악보 이미지: {model.croppedImageUri}</Text>
      <Text>
        {model.meterLabel} · {model.capacityTicks - model.remainingTicks}/
        {model.capacityTicks} ticks
      </Text>
      <StateMessage message={model.statusMessage} status={status} />
      {model.tokens.map((token) => (
        <Text key={token.id}>
          {token.label} · {token.startTick}–
          {token.startTick + token.durationTicks}
        </Text>
      ))}
      <ActionButton label="4분음표 넣기" onPress={model.addQuarterNote} />
      {model.status === "incomplete" ? (
        <ActionButton
          label="쉼표로 채우기"
          onPress={model.fillRemainingWithRest}
        />
      ) : null}
      <ActionButton
        label="들어보기"
        isDisabled={model.status !== "valid"}
        onPress={model.preview}
      />
    </ScreenScaffold>
  );
}
