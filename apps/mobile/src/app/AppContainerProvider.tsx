import React, { createContext, useContext, useEffect, useMemo } from "react";

import { KEEP_SCREEN_AWAKE_SETTING_KEY } from "../application/settings/settingKeys";

import type { AppContainer } from "./createAppContainer";
import { createDeviceAppContainer } from "./createDeviceAppContainer";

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
    () => container ?? createDeviceAppContainer(),
    [container],
  );

  useEffect(() => {
    let enabled = false;
    try {
      enabled = value.settings.get(KEEP_SCREEN_AWAKE_SETTING_KEY) === true;
    } catch {
      // Corrupt optional preferences fall back to the safe default.
    }
    void value.screenAwake.setEnabled(enabled).catch(() => {
      // The persisted preference remains available for a later retry.
    });
  }, [value]);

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
