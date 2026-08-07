import { ScoreCaptureScreen } from "./ScoreCaptureScreen";
import { useScoreCaptureViewModel } from "./useScoreCaptureViewModel";

export type ConnectedScoreCaptureScreenProps = {
  readonly onSelected: (sourceUri: string) => void;
  readonly onCancel: () => void;
};

export function ConnectedScoreCaptureScreen({
  onSelected,
  onCancel,
}: ConnectedScoreCaptureScreenProps) {
  return (
    <ScoreCaptureScreen
      viewModel={useScoreCaptureViewModel({ onSelected, onCancel })}
    />
  );
}
