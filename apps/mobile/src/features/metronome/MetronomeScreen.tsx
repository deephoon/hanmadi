import { Text } from "react-native";

import {
  ActionButton,
  ScreenScaffold,
  StateMessage,
} from "../../components/primitives";
import {
  createMetronomePreviewViewModel,
  type MetronomeViewModel,
} from "./viewModel";

export type MetronomeScreenProps = {
  readonly viewModel?: MetronomeViewModel;
};

export function MetronomeScreen({ viewModel }: MetronomeScreenProps) {
  const model = viewModel ?? createMetronomePreviewViewModel();
  return (
    <ScreenScaffold title="메트로놈" description="빠르기와 박자를 맞춰보세요.">
      <Text>{model.bpm} BPM</Text>
      <Text>{model.meterLabel}</Text>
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
      <ActionButton label="BPM 1 낮추기" onPress={model.decrementBpm} />
      <ActionButton label="BPM 1 높이기" onPress={model.incrementBpm} />
      {model.status === "error" ? (
        <ActionButton label="다시 시도" onPress={model.retry} />
      ) : (
        <ActionButton
          label={model.status === "playing" ? "일시정지" : "시작"}
          isDisabled={model.status === "preparing"}
          onPress={model.togglePlayback}
        />
      )}
    </ScreenScaffold>
  );
}
