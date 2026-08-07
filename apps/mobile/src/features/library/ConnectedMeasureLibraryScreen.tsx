import { MeasureLibraryScreen } from "./MeasureLibraryScreen";
import { useMeasureLibraryViewModel } from "./useMeasureLibraryViewModel";

export type ConnectedMeasureLibraryScreenProps = {
  readonly onOpen: (cardId: string) => void;
};

export function ConnectedMeasureLibraryScreen({
  onOpen,
}: ConnectedMeasureLibraryScreenProps) {
  return (
    <MeasureLibraryScreen viewModel={useMeasureLibraryViewModel({ onOpen })} />
  );
}
