import { createBottomTabNavigator } from "@react-navigation/bottom-tabs";
import { NavigationContainer } from "@react-navigation/native";
import { createNativeStackNavigator } from "@react-navigation/native-stack";

import { BottomNavigation } from "../components";
import { ConnectedScoreCaptureScreen } from "../features/capture/ConnectedScoreCaptureScreen";
import { ConnectedScoreCropScreen } from "../features/crop/ConnectedScoreCropScreen";
import { ConnectedRhythmEditorScreen } from "../features/editor/ConnectedRhythmEditorScreen";
import { ConnectedMeasureLibraryScreen } from "../features/library/ConnectedMeasureLibraryScreen";
import { ConnectedMetronomeScreen } from "../features/metronome/ConnectedMetronomeScreen";
import { ConnectedPracticePlayerScreen } from "../features/player/ConnectedPracticePlayerScreen";
import { ConnectedPracticeHomeScreen } from "../features/practice/ConnectedPracticeHomeScreen";
import { ConnectedMeasureSetupScreen } from "../features/setup/ConnectedMeasureSetupScreen";
import { ConnectedSettingsScreen } from "../features/settings/ConnectedSettingsScreen";
import { ConnectedChantLibraryScreen } from "../features/chant/ConnectedChantLibraryScreen";
import { ConnectedSoundLibraryScreen } from "../features/sounds/ConnectedSoundLibraryScreen";
import { ConnectedTunerScreen } from "../features/tuner/ConnectedTunerScreen";
import type {
  MetronomeStackParamList,
  PracticeRouteName,
  PracticeStackParamList,
  RootTabParamList,
} from "./types";

const Tab = createBottomTabNavigator<RootTabParamList>();
const Stack = createNativeStackNavigator<PracticeStackParamList>();
const MetronomeStack = createNativeStackNavigator<MetronomeStackParamList>();

/**
 * The metronome tab owns a stack so the sound library is one tap away from the
 * screen that uses it, instead of only living under practice settings.
 */
function MetronomeNavigator() {
  return (
    <MetronomeStack.Navigator screenOptions={{ headerShown: false }}>
      <MetronomeStack.Screen name="Metronome">
        {({ navigation }) => (
          <ConnectedMetronomeScreen
            openSoundLibrary={() =>
              navigation.navigate("MetronomeSoundLibrary")
            }
          />
        )}
      </MetronomeStack.Screen>
      <MetronomeStack.Screen name="MetronomeSoundLibrary">
        {({ navigation }) => (
          <ConnectedSoundLibraryScreen onBack={() => navigation.goBack()} />
        )}
      </MetronomeStack.Screen>
    </MetronomeStack.Navigator>
  );
}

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
          <ConnectedPracticeHomeScreen
            startCapture={() => navigation.navigate("ScoreCapture")}
            openLibrary={() => navigation.navigate("MeasureLibrary")}
            openSettings={() => navigation.navigate("Settings")}
            openCard={(cardId) =>
              navigation.navigate("PracticePlayer", { cardId })
            }
          />
        )}
      </Stack.Screen>
      <Stack.Screen name="ScoreCapture">
        {({ navigation }) => (
          <ConnectedScoreCaptureScreen
            onSelected={(sourceImageUri) =>
              navigation.navigate("ScoreCrop", { sourceImageUri })
            }
            onCancel={() => navigation.goBack()}
          />
        )}
      </Stack.Screen>
      <Stack.Screen
        name="ScoreCrop"
        initialParams={{ sourceImageUri: "file:///missing-image" }}
      >
        {({ navigation, route }) => (
          <ConnectedScoreCropScreen
            sourceUri={route.params.sourceImageUri}
            onConfirmed={(croppedImageUri) =>
              navigation.navigate("MeasureSetup", { croppedImageUri })
            }
            onCancel={() => navigation.goBack()}
          />
        )}
      </Stack.Screen>
      <Stack.Screen name="MeasureSetup">
        {({ navigation }) => (
          <ConnectedMeasureSetupScreen
            onContinue={(draftId) =>
              navigation.navigate("RhythmEditor", { draftId })
            }
          />
        )}
      </Stack.Screen>
      <Stack.Screen name="RhythmEditor">
        {({ navigation }) => (
          <ConnectedRhythmEditorScreen
            onSaved={(cardId) =>
              navigation.navigate("PracticePlayer", { cardId })
            }
          />
        )}
      </Stack.Screen>
      <Stack.Screen
        name="PracticePlayer"
        initialParams={{ cardId: "missing-card" }}
      >
        {({ route }) => (
          <ConnectedPracticePlayerScreen cardId={route.params.cardId} />
        )}
      </Stack.Screen>
      <Stack.Screen name="MeasureLibrary">
        {({ navigation }) => (
          <ConnectedMeasureLibraryScreen
            onOpen={(cardId) =>
              navigation.navigate("RhythmEditor", { draftId: cardId })
            }
          />
        )}
      </Stack.Screen>
      <Stack.Screen name="Settings">
        {({ navigation }) => (
          <ConnectedSettingsScreen
            onOpenSoundLibrary={() => navigation.navigate("SoundLibrary")}
            onOpenChantLibrary={() => navigation.navigate("ChantLibrary")}
          />
        )}
      </Stack.Screen>
      <Stack.Screen name="SoundLibrary">
        {({ navigation }) => (
          <ConnectedSoundLibraryScreen onBack={() => navigation.goBack()} />
        )}
      </Stack.Screen>
      <Stack.Screen name="ChantLibrary">
        {({ navigation }) => (
          <ConnectedChantLibraryScreen onBack={() => navigation.goBack()} />
        )}
      </Stack.Screen>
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
        <Tab.Screen name="MetronomeTab" component={MetronomeNavigator} />
        <Tab.Screen name="TunerTab" component={ConnectedTunerScreen} />
      </Tab.Navigator>
    </NavigationContainer>
  );
}
