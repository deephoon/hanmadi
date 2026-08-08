import React from "react";

import { MetronomeScreen } from "./MetronomeScreen";
import { useMetronomeViewModel } from "./useMetronomeViewModel";

export type ConnectedMetronomeScreenProps = {
  readonly openSoundLibrary: () => void;
};

/**
 * Keeps the navigator free of application wiring: the screen stays a pure view
 * over its ViewModel, and this is the only place that reaches for the container.
 */
export function ConnectedMetronomeScreen({
  openSoundLibrary,
}: ConnectedMetronomeScreenProps) {
  return (
    <MetronomeScreen
      viewModel={useMetronomeViewModel()}
      onOpenSoundLibrary={openSoundLibrary}
    />
  );
}
