import { SettingsScreen } from "./SettingsScreen";
import { useSettingsViewModel } from "./useSettingsViewModel";

export function ConnectedSettingsScreen() {
  return <SettingsScreen viewModel={useSettingsViewModel()} />;
}
