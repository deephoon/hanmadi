import React from "react";

import { ChantLibraryScreen } from "./ChantLibraryScreen";
import { useChantLibraryViewModel } from "./useChantLibraryViewModel";

export type ConnectedChantLibraryScreenProps = {
  readonly onBack: () => void;
};

export function ConnectedChantLibraryScreen({
  onBack,
}: ConnectedChantLibraryScreenProps) {
  return (
    <ChantLibraryScreen
      viewModel={useChantLibraryViewModel()}
      onBack={onBack}
    />
  );
}
