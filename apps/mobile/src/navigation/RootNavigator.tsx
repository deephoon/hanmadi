import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import { NavigationContainer } from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";

import { BottomNavigation } from "../components";
import { ScoreCaptureScreen } from "../features/capture/ScoreCaptureScreen";
import { createScoreCapturePreviewViewModel } from "../features/capture/viewModel";
import { ScoreCropScreen } from "../features/crop/ScoreCropScreen";
import { createScoreCropPreviewViewModel } from "../features/crop/viewModel";
import { RhythmEditorScreen } from "../features/editor/RhythmEditorScreen";
import { createRhythmEditorPreviewViewModel } from "../features/editor/viewModel";
import { MeasureLibraryScreen } from "../features/library/MeasureLibraryScreen";
import { createMeasureLibraryPreviewViewModel } from "../features/library/viewModel";
import { ConnectedMetronomeScreen } from "../features/metronome/ConnectedMetronomeScreen";
import { PracticePlayerScreen } from "../features/player/PracticePlayerScreen";
import { PracticeHomeScreen } from "../features/practice/PracticeHomeScreen";
import { createPracticeHomePreviewViewModel } from "../features/practice/viewModel";
import { MeasureSetupScreen } from "../features/setup/MeasureSetupScreen";
import { createMeasureSetupPreviewViewModel } from "../features/setup/viewModel";
import { SettingsScreen } from "../features/settings/SettingsScreen";
import { TunerScreen } from "../features/tuner/TunerScreen";
import type {
  PracticeRouteName,
  PracticeStackParamList,
  RootTabParamList,
} from "./types";

const Tab = createBottomTabNavigator<RootTabParamList>();
const Stack = createNativeStackNavigator<PracticeStackParamList>();

type PracticeNavigatorProps = {
  readonly initialRouteName?: PracticeRouteName;
};

export function PracticeNavigator({
  initialRouteName = "PracticeHome",
}: PracticeNavigatorProps) {
  return (
    <Stack.Navigator
      initialRouteName={initialRouteName}
      screenOptions={{ headerShown: false }}
    >
      <Stack.Screen name="PracticeHome">
        {({ navigation }) => (
          <PracticeHomeScreen
            viewModel={createPracticeHomePreviewViewModel({
              startCapture: () => navigation.navigate("ScoreCapture"),
              openLibrary: () => navigation.navigate("MeasureLibrary"),
              openSettings: () => navigation.navigate("Settings"),
              openCard: (cardId) =>
                navigation.navigate("PracticePlayer", { cardId }),
            })}
          />
        )}
      </Stack.Screen>
      <Stack.Screen name="ScoreCapture">
        {({ navigation }) => (
          <ScoreCaptureScreen
            viewModel={createScoreCapturePreviewViewModel({
              capture: () =>
                navigation.navigate("ScoreCrop", {
                  sourceImageUri: "mock://camera",
                }),
              chooseFromLibrary: () =>
                navigation.navigate("ScoreCrop", {
                  sourceImageUri: "mock://library",
                }),
              cancel: () => navigation.goBack(),
            })}
          />
        )}
      </Stack.Screen>
      <Stack.Screen name="ScoreCrop">
        {({ navigation }) => (
          <ScoreCropScreen
            viewModel={createScoreCropPreviewViewModel({
              confirm: () =>
                navigation.navigate("MeasureSetup", {
                  croppedImageUri: "mock://cropped",
                }),
              cancel: () => navigation.goBack(),
            })}
          />
        )}
      </Stack.Screen>
      <Stack.Screen name="MeasureSetup">
        {({ navigation }) => (
          <MeasureSetupScreen
            viewModel={createMeasureSetupPreviewViewModel({
              continueToEditor: () =>
                navigation.navigate("RhythmEditor", { draftId: null }),
            })}
          />
        )}
      </Stack.Screen>
      <Stack.Screen name="RhythmEditor">
        {({ navigation }) => (
          <RhythmEditorScreen
            viewModel={createRhythmEditorPreviewViewModel({
              preview: () =>
                navigation.navigate("PracticePlayer", {
                  cardId: "preview-card",
                }),
            })}
          />
        )}
      </Stack.Screen>
      <Stack.Screen name="PracticePlayer" component={PracticePlayerScreen} />
      <Stack.Screen name="MeasureLibrary">
        {({ navigation }) => (
          <MeasureLibraryScreen
            viewModel={createMeasureLibraryPreviewViewModel({
              openCard: (cardId) =>
                navigation.navigate("PracticePlayer", { cardId }),
            })}
          />
        )}
      </Stack.Screen>
      <Stack.Screen name="Settings" component={SettingsScreen} />
    </Stack.Navigator>
  );
}

export function RootNavigator() {
  return (
    <NavigationContainer>
      <Tab.Navigator
        screenOptions={{ headerShown: false }}
        tabBar={({ state, navigation }) => (
          <BottomNavigation
            items={[
              { key: "PracticeTab", label: "연습", iconName: "music" },
              { key: "MetronomeTab", label: "메트로놈", iconName: "clock" },
              { key: "TunerTab", label: "튜너", iconName: "activity" },
            ]}
            selectedKey={state.routeNames[state.index] ?? ""}
            onSelect={(key) => navigation.navigate(key)}
          />
        )}
      >
        <Tab.Screen name="PracticeTab" component={PracticeNavigator} />
        <Tab.Screen name="MetronomeTab" component={ConnectedMetronomeScreen} />
        <Tab.Screen name="TunerTab" component={TunerScreen} />
      </Tab.Navigator>
    </NavigationContainer>
  );
}
