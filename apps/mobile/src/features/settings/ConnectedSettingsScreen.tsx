import React from "react";

import { SettingsScreen } from "./SettingsScreen";
import { useSettingsViewModel } from "./useSettingsViewModel";

export type ConnectedSettingsScreenProps = {
  readonly onOpenSoundLibrary: () => void;
};

export function ConnectedSettingsScreen({
  onOpenSoundLibrary,
}: ConnectedSettingsScreenProps) {
  return (
    <SettingsScreen
      viewModel={useSettingsViewModel()}
      onOpenSoundLibrary={onOpenSoundLibrary}
    />
  );
}
