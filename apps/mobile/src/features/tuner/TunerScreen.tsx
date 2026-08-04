import { Text } from "react-native";

import {
  ActionButton,
  ScreenScaffold,
  StateMessage,
} from "../../components/primitives";
import { createTunerPreviewViewModel, type TunerViewModel } from "./viewModel";

export type TunerScreenProps = {
  readonly viewModel?: TunerViewModel;
};

export function TunerScreen({ viewModel }: TunerScreenProps) {
  const model = viewModel ?? createTunerPreviewViewModel();
  const isListening = model.status.startsWith("listening");
  return (
    <ScreenScaffold title="튜너">
      {model.noteName ? <Text>{model.noteName}</Text> : null}
      {model.frequencyHz === null ? null : (
        <Text>{model.frequencyHz.toFixed(1)} Hz</Text>
      )}
      {model.cents === null ? null : (
        <Text>
          {model.cents > 0 ? "+" : ""}
          {model.cents}¢
        </Text>
      )}
      <StateMessage
        message={model.message}
        status={model.status === "error" ? "error" : "info"}
      />
      <ActionButton
        label={isListening ? "정지" : "시작"}
        onPress={isListening ? model.stop : model.start}
      />
    </ScreenScaffold>
  );
}
