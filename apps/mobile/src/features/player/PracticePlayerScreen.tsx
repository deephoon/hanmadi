import { Text } from "react-native";

import {
  ActionButton,
  ScreenScaffold,
  StateMessage,
} from "../../components/primitives";
import {
  createPracticePlayerPreviewViewModel,
  type PracticePlayerViewModel,
} from "./viewModel";

export type PracticePlayerScreenProps = {
  readonly viewModel?: PracticePlayerViewModel;
};

export function PracticePlayerScreen({ viewModel }: PracticePlayerScreenProps) {
  const model = viewModel ?? createPracticePlayerPreviewViewModel();
  return (
    <ScreenScaffold title="따라 하기" description={model.title}>
      <Text>{model.bpm} BPM</Text>
      <Text>
        현재 박:{" "}
        {model.currentBeatIndex === null ? "대기" : model.currentBeatIndex + 1}
      </Text>
      {model.message ? (
        <StateMessage
          message={model.message}
          status={model.status === "error" ? "error" : "info"}
        />
      ) : null}
      {model.status === "error" ? (
        <ActionButton label="다시 시도" onPress={model.retry} />
      ) : (
        <ActionButton
          label={model.isPlaying ? "일시정지" : "시작"}
          isDisabled={model.status === "preparing"}
          onPress={model.togglePlayback}
        />
      )}
    </ScreenScaffold>
  );
}
