import React from "react";

import { SettingsScreen } from "./SettingsScreen";
import { useSettingsViewModel } from "./useSettingsViewModel";

export type ConnectedSettingsScreenProps = {
  readonly onOpenSoundLibrary: () => void;
  readonly onOpenChantLibrary: () => void;
};

export function ConnectedSettingsScreen({
  onOpenSoundLibrary,
  onOpenChantLibrary,
}: ConnectedSettingsScreenProps) {
  return (
    <SettingsScreen
      viewModel={useSettingsViewModel()}
      onOpenSoundLibrary={onOpenSoundLibrary}
      onOpenChantLibrary={onOpenChantLibrary}
    />
  );
}
