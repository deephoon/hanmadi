import { TunerScreen } from "./TunerScreen";
import { useTunerViewModel } from "./useTunerViewModel";

export function ConnectedTunerScreen() {
  return <TunerScreen viewModel={useTunerViewModel()} />;
}
