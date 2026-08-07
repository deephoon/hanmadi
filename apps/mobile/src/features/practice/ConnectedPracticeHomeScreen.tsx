import { PracticeHomeScreen } from "./PracticeHomeScreen";
import {
  usePracticeHomeViewModel,
  type UsePracticeHomeViewModelOptions,
} from "./usePracticeHomeViewModel";

export function ConnectedPracticeHomeScreen(
  props: UsePracticeHomeViewModelOptions,
) {
  return <PracticeHomeScreen viewModel={usePracticeHomeViewModel(props)} />;
}
