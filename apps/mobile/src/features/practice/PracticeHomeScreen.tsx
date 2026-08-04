import { Text } from "react-native";

import {
  ActionButton,
  ScreenScaffold,
  StateMessage,
} from "../../components/primitives";
import {
  createPracticeHomePreviewViewModel,
  type PracticeHomeViewModel,
} from "./viewModel";

export type PracticeHomeScreenProps = {
  readonly viewModel?: PracticeHomeViewModel;
};

export function PracticeHomeScreen({ viewModel }: PracticeHomeScreenProps) {
  const model = viewModel ?? createPracticeHomePreviewViewModel();
  return (
    <ScreenScaffold title="연습" description="오늘 어떤 부분을 연습할까요?">
      <ActionButton label="악보 한 마디 찍기" onPress={model.startCapture} />
      <ActionButton label="내 마디" onPress={model.openLibrary} />
      <ActionButton label="설정" onPress={model.openSettings} />
      {model.message ? (
        <StateMessage
          message={model.message}
          status={model.status === "error" ? "error" : "info"}
        />
      ) : null}
      {model.recentCards.map((card) => (
        <ActionButton
          key={card.id}
          label={`${card.title} · ${card.bpm} BPM · ${card.meterLabel}`}
          onPress={() => model.openCard(card.id)}
        />
      ))}
      {model.status === "empty" ? (
        <Text>아직 저장한 마디가 없습니다.</Text>
      ) : null}
    </ScreenScaffold>
  );
}
