import React, { createContext, useContext, useMemo } from "react";

import { loadNativeAudioBindings } from "../native/adapters/loadNativeAudioBindings";
import { createAppContainer, type AppContainer } from "./createAppContainer";

const AppContainerContext = createContext<AppContainer | null>(null);

export type AppContainerProviderProps = {
  readonly children: React.ReactNode;
  /** Tests and previews inject their own container instead of resolving one. */
  readonly container?: AppContainer;
};

export function AppContainerProvider({
  children,
  container,
}: AppContainerProviderProps) {
  const value = useMemo(
    () =>
      container ?? createAppContainer({ bindings: loadNativeAudioBindings() }),
    [container],
  );

  return (
    <AppContainerContext.Provider value={value}>
      {children}
    </AppContainerContext.Provider>
  );
}

export function useAppContainer(): AppContainer {
  const container = useContext(AppContainerContext);
  if (!container) {
    throw new Error(
      "useAppContainer must be used inside an AppContainerProvider",
    );
  }
  return container;
}
