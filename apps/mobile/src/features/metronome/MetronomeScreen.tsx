import React from "react";
import { View, StyleSheet, ScrollView } from "react-native";
import {
  TopAppBar,
  PrimaryCTA,
  StatusBanner,
  TempoDisplay,
  NumberStepper,
  BeatIndicator,
  AppButton,
  SegmentedControl,
} from "../../components";
import {
  createMetronomePreviewViewModel,
  METER_OPTIONS,
  SUBDIVISION_OPTIONS,
  type MeterOption,
  type MetronomeViewModel,
  type SubdivisionOption,
} from "./viewModel";
import { useTheme } from "../../design-system/ThemeProvider";

export type MetronomeScreenProps = {
  readonly viewModel?: MetronomeViewModel;
  readonly onOpenSoundLibrary?: () => void;
};

const SUBDIVISION_LABELS: Record<SubdivisionOption, string> = {
  "1": "정박",
  "2": "8분",
  "3": "셋잇단",
  "4": "16분",
};

export function MetronomeScreen({
  viewModel,
  onOpenSoundLibrary,
}: MetronomeScreenProps) {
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
        style={styles.fill}
        contentContainerStyle={{
          padding: theme.spacing.lg,
          gap: theme.spacing.lg,
        }}
      >
        {model.message ? (
          <StatusBanner
            title={model.message}
            status={model.status === "error" ? "error" : "info"}
          />
        ) : null}

        <View style={{ alignItems: "center", marginTop: theme.spacing.lg }}>
          <TempoDisplay
            bpm={model.bpm}
            label="현재 템포"
            size="prominent"
            isChanging={false}
            activeBeatIndex={model.currentBeatIndex}
            isPlaying={model.status === "playing"}
          />
        </View>

        <View style={{ alignItems: "center" }}>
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

        <View style={{ flexDirection: "row", gap: theme.spacing.sm }}>
          <View style={styles.fill}>
            <AppButton
              label="-5"
              intent="secondary"
              size="medium"
              isDisabled={false}
              isLoading={false}
              accessibilityHint="템포를 5 낮춥니다"
              onPress={() => model.nudgeBpm(-5)}
            />
          </View>
          <View style={styles.fill}>
            <AppButton
              label="탭"
              intent="secondary"
              size="medium"
              isDisabled={false}
              isLoading={false}
              accessibilityHint="원하는 박자에 맞춰 두 번 이상 누르면 템포가 맞춰집니다"
              onPress={model.tapTempo}
            />
          </View>
          <View style={styles.fill}>
            <AppButton
              label="+5"
              intent="secondary"
              size="medium"
              isDisabled={false}
              isLoading={false}
              accessibilityHint="템포를 5 올립니다"
              onPress={() => model.nudgeBpm(5)}
            />
          </View>
        </View>

        <SegmentedControl<MeterOption>
          label="박자"
          options={METER_OPTIONS.map((meter) => ({
            value: meter,
            label: meter,
          }))}
          value={model.meterLabel}
          onChange={model.selectMeter}
        />

        <SegmentedControl<SubdivisionOption>
          label="세분화"
          options={SUBDIVISION_OPTIONS.map((option) => ({
            value: option,
            label: SUBDIVISION_LABELS[option],
          }))}
          value={model.subdivision}
          onChange={model.selectSubdivision}
        />

        <AppButton
          label={`소리: ${model.soundName}`}
          intent="quiet"
          size="medium"
          isDisabled={!onOpenSoundLibrary}
          isLoading={false}
          accessibilityHint="메트로놈 소리를 고르거나 직접 녹음합니다"
          onPress={() => onOpenSoundLibrary?.()}
        />
      </ScrollView>

      <View style={{ padding: theme.spacing.lg }}>
        {model.status === "error" ? (
          <PrimaryCTA label="다시 시도" onPress={model.retry} />
        ) : (
          <PrimaryCTA
            label={model.status === "playing" ? "일시정지" : "시작"}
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
  fill: {
    flex: 1,
  },
});
