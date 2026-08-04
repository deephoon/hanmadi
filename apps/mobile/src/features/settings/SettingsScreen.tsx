import { Text } from "react-native";

import {
  ActionButton,
  ScreenScaffold,
  StateMessage,
} from "../../components/primitives";
import {
  createSettingsPreviewViewModel,
  type SettingsViewModel,
} from "./viewModel";

export type SettingsScreenProps = {
  readonly viewModel?: SettingsViewModel;
};

export function SettingsScreen({ viewModel }: SettingsScreenProps) {
  const model = viewModel ?? createSettingsPreviewViewModel();
  return (
    <ScreenScaffold title="설정">
      <Text>기본 BPM: {model.defaultBpm}</Text>
      <ActionButton
        label="기본 BPM 낮추기"
        onPress={model.decrementDefaultBpm}
      />
      <ActionButton
        label="기본 BPM 높이기"
        onPress={model.incrementDefaultBpm}
      />
      <Text>기준음 A4: {model.referenceA4Hz} Hz</Text>
      <ActionButton label="기준음 낮추기" onPress={model.decrementReference} />
      <ActionButton label="기준음 높이기" onPress={model.incrementReference} />
      <ActionButton
        label={`화면 켜짐 유지 ${model.keepScreenAwake ? "끄기" : "켜기"}`}
        onPress={model.toggleKeepScreenAwake}
      />
      {model.message ? <StateMessage message={model.message} /> : null}
    </ScreenScaffold>
  );
}
