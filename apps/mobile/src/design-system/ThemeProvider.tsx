import type { DesignTokens } from "@hanmadi/design-tokens";
import React, { createContext, useContext, useMemo } from "react";
import { useColorScheme } from "react-native";
import { lightTheme, darkTheme } from "./theme";

const ThemeContext = createContext<DesignTokens>(lightTheme);

export function ThemeProvider({
  children,
}: {
  readonly children: React.ReactNode;
}) {
  const colorScheme = useColorScheme();

  const theme = useMemo(() => {
    return colorScheme === "dark" ? darkTheme : lightTheme;
  }, [colorScheme]);

  return (
    <ThemeContext.Provider value={theme}>{children}</ThemeContext.Provider>
  );
}

export function useTheme(): DesignTokens {
  return useContext(ThemeContext);
}
