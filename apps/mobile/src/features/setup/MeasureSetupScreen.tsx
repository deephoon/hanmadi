import React from "react";
import { View, StyleSheet, ScrollView } from "react-native";
import type { CountMode } from "@hanmadi/domain";
import type { SegmentOption } from "@hanmadi/design-tokens";
import {
  TopAppBar,
  PrimaryCTA,
  NumberStepper,
  SegmentedControl,
  TempoDisplay,
  StatusBanner,
} from "../../components";
import {
  createMeasureSetupPreviewViewModel,
  type MeasureSetupViewModel,
} from "./viewModel";
import { useTheme } from "../../design-system/ThemeProvider";

export type MeasureSetupScreenProps = {
  readonly viewModel?: MeasureSetupViewModel;
};

// Values must stay inside the domain CountMode union — the repository rejects anything
// else as corrupt on save. Labels are Antigravity-owned copy.
const COUNT_MODE_OPTIONS: readonly SegmentOption<CountMode>[] = [
  { label: "숫자", value: "number" },
  { label: "리듬 말", value: "rhythm" },
  { label: "둘 다", value: "both" },
  { label: "구음", value: "chant" },
];

export function MeasureSetupScreen({ viewModel }: MeasureSetupScreenProps) {
  const model = viewModel ?? createMeasureSetupPreviewViewModel();
  const theme = useTheme();

  return (
    <View
      style={[
        styles.container,
        { backgroundColor: theme.colors.background.canvas },
      ]}
    >
      <TopAppBar title="연습 설정" />
      <ScrollView
        contentContainerStyle={{
          padding: theme.spacing.lg,
          gap: theme.spacing.xl,
        }}
      >
        {model.errorMessage ? (
          <StatusBanner status="error" title={model.errorMessage} />
        ) : null}

        <View style={{ alignItems: "center" }}>
          <TempoDisplay
            bpm={model.bpm}
            label="템포 설정"
            size="prominent"
            isChanging={false}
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

        <SegmentedControl
          label="박자표"
          value={model.meterLabel}
          options={[
            { label: "2/4", value: "2/4" },
            { label: "3/4", value: "3/4" },
            { label: "4/4", value: "4/4" },
            { label: "6/8", value: "6/8" },
          ]}
          onChange={(val) => {
            const [numerator, denominator] = val.split("/").map(Number);
            if (numerator && denominator) {
              model.selectTimeSignature(numerator, denominator);
            }
          }}
        />

        <SegmentedControl<CountMode>
          label="세는 방법"
          value={model.countMode}
          options={COUNT_MODE_OPTIONS}
          onChange={model.selectCountMode}
        />
      </ScrollView>

      <View style={{ padding: theme.spacing.lg }}>
        <PrimaryCTA label="리듬 만들기" onPress={model.continueToEditor} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
});
