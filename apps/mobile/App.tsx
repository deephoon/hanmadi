import { StatusBar } from "expo-status-bar";
import { SafeAreaProvider } from "react-native-safe-area-context";

import { AppContainerProvider } from "./src/app/AppContainerProvider";
import { ThemeProvider } from "./src/design-system/ThemeProvider";
import { RootNavigator } from "./src/navigation/RootNavigator";

export default function App() {
  return (
    <SafeAreaProvider>
      <AppContainerProvider>
        <ThemeProvider>
          <RootNavigator />
          <StatusBar style="auto" />
        </ThemeProvider>
      </AppContainerProvider>
    </SafeAreaProvider>
  );
}
