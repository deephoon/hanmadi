import React from "react";

import { SoundLibraryScreen } from "./SoundLibraryScreen";
import { useSoundLibraryViewModel } from "./useSoundLibraryViewModel";

export type ConnectedSoundLibraryScreenProps = {
  readonly onBack: () => void;
};

export function ConnectedSoundLibraryScreen({
  onBack,
}: ConnectedSoundLibraryScreenProps) {
  return (
    <SoundLibraryScreen
      viewModel={useSoundLibraryViewModel()}
      onBack={onBack}
    />
  );
}
