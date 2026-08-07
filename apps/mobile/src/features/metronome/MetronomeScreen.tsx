import React from "react";
import { View, StyleSheet, ScrollView } from "react-native";
import {
  TopAppBar,
  PrimaryCTA,
  StatusBanner,
  TempoDisplay,
  NumberStepper,
  BeatIndicator,
} from "../../components";
import {
  createMetronomePreviewViewModel,
  type MetronomeViewModel,
} from "./viewModel";
import { useTheme } from "../../design-system/ThemeProvider";

export type MetronomeScreenProps = {
  readonly viewModel?: MetronomeViewModel;
};

export function MetronomeScreen({ viewModel }: MetronomeScreenProps) {
  const model = viewModel ?? createMetronomePreviewViewModel();
  const theme = useTheme();

  return (
    <View
      style={[
        styles.container,
        { backgroundColor: theme.colors.background.canvas },
      ]}
    >
      <TopAppBar title="메트로놈" />

      <ScrollView
        contentContainerStyle={{
          padding: theme.spacing.lg,
          gap: theme.spacing.xl,
        }}
      >
        {model.message ? (
          <StatusBanner
            title={model.message}
            status={model.status === "error" ? "error" : "info"}
          />
        ) : null}

        <View style={{ alignItems: "center", marginTop: theme.spacing.xxl }}>
          <TempoDisplay
            bpm={model.bpm}
            label="현재 템포"
            size="prominent"
            isChanging={false}
          />
        </View>

        <View style={{ alignItems: "center", marginTop: theme.spacing.md }}>
          <BeatIndicator
            beatCount={model.beatCount}
            activeBeatIndex={model.currentBeatIndex}
            accentIndices={model.accentIndices}
            isPlaying={model.status === "playing"}
            accessibilityLabel={`${model.meterLabel} 비트 진행 상태`}
          />
        </View>

        <NumberStepper
          label="BPM 조절"
          value={model.bpm}
          minimum={30}
          maximum={300}
          step={1}
          isDisabled={false}
          decrementAccessibilityLabel="BPM 감소"
          incrementAccessibilityLabel="BPM 증가"
          onChange={(newVal) => {
            if (newVal > model.bpm) model.incrementBpm();
            else if (newVal < model.bpm) model.decrementBpm();
          }}
        />
      </ScrollView>

      <View
        style={{ padding: theme.spacing.lg, paddingBottom: theme.spacing.xxl }}
      >
        {model.status === "error" ? (
          <PrimaryCTA label="다시 시도" onPress={model.retry} />
        ) : (
          <PrimaryCTA
            label={model.status === "playing" ? "일시정지" : "시작"}
            isDisabled={model.status === "preparing"}
            onPress={model.togglePlayback}
          />
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
});
