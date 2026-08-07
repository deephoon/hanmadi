import React from "react";

import { MetronomeScreen } from "./MetronomeScreen";
import { useMetronomeViewModel } from "./useMetronomeViewModel";

/**
 * Keeps the navigator free of application wiring: the screen stays a pure view
 * over its ViewModel, and this is the only place that reaches for the container.
 */
export function ConnectedMetronomeScreen() {
  return <MetronomeScreen viewModel={useMetronomeViewModel()} />;
}
