import React from "react";
import { View, StyleSheet, ScrollView } from "react-native";
import {
  TopAppBar,
  PrimaryCTA,
  StatusBanner,
  BeatIndicator,
  TempoDisplay,
} from "../../components";
import {
  createPracticePlayerPreviewViewModel,
  type PracticePlayerViewModel,
} from "./viewModel";
import { useTheme } from "../../design-system/ThemeProvider";

export type PracticePlayerScreenProps = {
  readonly viewModel?: PracticePlayerViewModel;
};

export function PracticePlayerScreen({ viewModel }: PracticePlayerScreenProps) {
  const model = viewModel ?? createPracticePlayerPreviewViewModel();
  const theme = useTheme();

  return (
    <View
      style={[
        styles.container,
        { backgroundColor: theme.colors.background.canvas },
      ]}
    >
      <TopAppBar title={model.title} />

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
            activeBeatIndex={model.currentBeatIndex}
            isPlaying={model.isPlaying}
          />
        </View>

        <View style={{ alignItems: "center", marginTop: theme.spacing.lg }}>
          <BeatIndicator
            beatCount={model.beatCount}
            activeBeatIndex={model.currentBeatIndex}
            accentIndices={model.accentIndices}
            isPlaying={model.isPlaying}
            accessibilityLabel={`${model.meterLabel} 비트 진행 상태`}
          />
        </View>
      </ScrollView>

      <View
        style={{ padding: theme.spacing.lg, paddingBottom: theme.spacing.xxl }}
      >
        {model.status === "error" ? (
          <PrimaryCTA label="다시 시도" onPress={model.retry} />
        ) : (
          <PrimaryCTA
            label={model.isPlaying ? "일시정지" : "시작"}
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
