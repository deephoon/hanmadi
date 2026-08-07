import { ScoreCropScreen } from "./ScoreCropScreen";
import { useScoreCropViewModel } from "./useScoreCropViewModel";

export type ConnectedScoreCropScreenProps = {
  readonly sourceUri: string;
  readonly onConfirmed: (croppedUri: string) => void;
  readonly onCancel: () => void;
};

export function ConnectedScoreCropScreen({
  sourceUri,
  onConfirmed,
  onCancel,
}: ConnectedScoreCropScreenProps) {
  return (
    <ScoreCropScreen
      viewModel={useScoreCropViewModel({
        sourceUri,
        onConfirmed,
        onCancel,
      })}
    />
  );
}
