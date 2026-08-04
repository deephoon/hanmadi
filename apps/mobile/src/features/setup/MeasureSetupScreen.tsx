import { Text } from "react-native";

import {
  ActionButton,
  ScreenScaffold,
  StateMessage,
} from "../../components/primitives";
import {
  createMeasureSetupPreviewViewModel,
  type MeasureSetupViewModel,
} from "./viewModel";

export type MeasureSetupScreenProps = {
  readonly viewModel?: MeasureSetupViewModel;
};

export function MeasureSetupScreen({ viewModel }: MeasureSetupScreenProps) {
  const model = viewModel ?? createMeasureSetupPreviewViewModel();
  return (
    <ScreenScaffold
      title="연습 설정"
      description="기본값으로 바로 시작해도 됩니다."
    >
      <Text>{model.title}</Text>
      <Text>{model.bpm} BPM</Text>
      <ActionButton label="BPM 1 낮추기" onPress={model.decrementBpm} />
      <ActionButton label="BPM 1 높이기" onPress={model.incrementBpm} />
      <Text>몇 박자인가요? {model.meterLabel}</Text>
      <ActionButton label="4/4" onPress={model.selectFourFour} />
      <ActionButton label="6/8" onPress={model.selectSixEight} />
      <Text>세는 방법: {model.countMode}</Text>
      {model.errorMessage ? (
        <StateMessage message={model.errorMessage} status="error" />
      ) : null}
      <ActionButton label="리듬 만들기" onPress={model.continueToEditor} />
    </ScreenScaffold>
  );
}
