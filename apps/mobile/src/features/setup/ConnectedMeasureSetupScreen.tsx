import { MeasureSetupScreen } from "./MeasureSetupScreen";
import { useMeasureSetupViewModel } from "./useMeasureSetupViewModel";

export type ConnectedMeasureSetupScreenProps = {
  readonly onContinue: (draftId: string) => void;
};

export function ConnectedMeasureSetupScreen({
  onContinue,
}: ConnectedMeasureSetupScreenProps) {
  return (
    <MeasureSetupScreen viewModel={useMeasureSetupViewModel({ onContinue })} />
  );
}
