import { Text } from "react-native";

import {
  ActionButton,
  ScreenScaffold,
  StateMessage,
} from "../../components/primitives";
import {
  createScoreCropPreviewViewModel,
  type ScoreCropViewModel,
} from "./viewModel";

export type ScoreCropScreenProps = {
  readonly viewModel?: ScoreCropViewModel;
};

export function ScoreCropScreen({ viewModel }: ScoreCropScreenProps) {
  const model = viewModel ?? createScoreCropPreviewViewModel();
  return (
    <ScreenScaffold title="한 마디 고르기">
      <Text>이미지: {model.imageUri}</Text>
      <Text>회전: {model.rotationDegrees}°</Text>
      {model.message ? (
        <StateMessage
          message={model.message}
          status={model.status === "error" ? "error" : "info"}
        />
      ) : null}
      <ActionButton label="90도 회전" onPress={model.rotate} />
      {model.status === "error" ? (
        <ActionButton label="다시 시도" onPress={model.retry} />
      ) : null}
      <ActionButton
        label={model.status === "processing" ? "이미지 준비 중" : "다음"}
        isDisabled={model.status === "processing"}
        onPress={model.confirm}
      />
      <ActionButton label="취소" onPress={model.cancel} />
    </ScreenScaffold>
  );
}
