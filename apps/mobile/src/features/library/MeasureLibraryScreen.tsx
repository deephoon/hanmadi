import { Text } from "react-native";

import {
  ActionButton,
  ScreenScaffold,
  StateMessage,
} from "../../components/primitives";
import {
  createMeasureLibraryPreviewViewModel,
  type MeasureLibraryViewModel,
} from "./viewModel";

export type MeasureLibraryScreenProps = {
  readonly viewModel?: MeasureLibraryViewModel;
};

export function MeasureLibraryScreen({ viewModel }: MeasureLibraryScreenProps) {
  const model = viewModel ?? createMeasureLibraryPreviewViewModel();
  return (
    <ScreenScaffold title="내 마디">
      {model.message ? (
        <StateMessage
          message={model.message}
          status={model.status === "error" ? "error" : "info"}
        />
      ) : null}
      {model.status === "empty" ? (
        <Text>아직 저장한 마디가 없습니다.</Text>
      ) : null}
      {model.cards.map((card) => (
        <Text key={card.id}>
          <Text onPress={() => model.openCard(card.id)}>
            {card.title} · {card.bpm} BPM · {card.meterLabel}
          </Text>
          <Text onPress={() => model.deleteCard(card.id)}> 삭제</Text>
        </Text>
      ))}
      {model.status === "error" ? (
        <ActionButton label="다시 시도" onPress={model.retry} />
      ) : null}
    </ScreenScaffold>
  );
}
