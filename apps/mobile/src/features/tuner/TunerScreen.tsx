import React from "react";
import { View, StyleSheet, Text } from "react-native";
import {
  TopAppBar,
  PrimaryCTA,
  StatusBanner,
  TunerGauge,
  PitchConfidence,
} from "../../components";
import { createTunerPreviewViewModel, type TunerViewModel } from "./viewModel";
import { useTheme } from "../../design-system/ThemeProvider";

export type TunerScreenProps = {
  readonly viewModel?: TunerViewModel;
};

export function TunerScreen({ viewModel }: TunerScreenProps) {
  const model = viewModel ?? createTunerPreviewViewModel();
  const theme = useTheme();
  const isListening = model.status.startsWith("listening");
  const isPreparing = model.status === "preparing";

  const confidence =
    model.status === "listening-stable"
      ? 1
      : model.status === "listening-unstable"
        ? 0.5
        : 0;

  return (
    <View
      style={[
        styles.container,
        { backgroundColor: theme.colors.background.canvas },
      ]}
    >
      <TopAppBar title="튜너" />

      <View
        style={{
          paddingHorizontal: theme.spacing.lg,
          paddingTop: theme.spacing.lg,
          width: "100%",
        }}
      >
        {model.message ? (
          <StatusBanner
            title={model.message}
            status={model.status === "error" ? "error" : "info"}
          />
        ) : null}
      </View>

      <View
        style={{
          padding: theme.spacing.lg,
          gap: theme.spacing.lg,
          flex: 1,
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <View style={{ marginVertical: theme.spacing.xxl }}>
          <TunerGauge cents={model.cents ?? 0} note={model.noteName ?? "--"} />
        </View>

        {model.frequencyHz !== null && (
          <Text
            style={[
              theme.typography.label,
              { color: theme.colors.content.secondary },
            ]}
          >
            {model.frequencyHz.toFixed(1)} Hz
          </Text>
        )}

        <View
          style={{ width: "100%", maxWidth: 200, marginTop: theme.spacing.xl }}
        >
          <PitchConfidence confidence={confidence} />
        </View>
      </View>

      <View
        style={{ padding: theme.spacing.lg, paddingBottom: theme.spacing.xxl }}
      >
        <PrimaryCTA
          label={
            isListening
              ? "정지"
              : model.status === "denied"
                ? model.isPermissionBlocked
                  ? "설정 열기"
                  : "권한 다시 요청"
                : isPreparing
                  ? "준비 중"
                  : "시작"
          }
          isDisabled={isPreparing}
          onPress={isListening ? model.stop : model.start}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
});
