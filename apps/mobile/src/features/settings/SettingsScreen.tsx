import React from "react";
import { View, StyleSheet, ScrollView } from "react-native";
import {
  TopAppBar,
  NumberStepper,
  StatusBanner,
  AppButton,
} from "../../components";
import {
  createSettingsPreviewViewModel,
  type SettingsViewModel,
} from "./viewModel";
import { useTheme } from "../../design-system/ThemeProvider";

export type SettingsScreenProps = {
  readonly viewModel?: SettingsViewModel;
  readonly onOpenSoundLibrary?: () => void;
  readonly onOpenChantLibrary?: () => void;
};

export function SettingsScreen({
  viewModel,
  onOpenSoundLibrary,
  onOpenChantLibrary,
}: SettingsScreenProps) {
  const model = viewModel ?? createSettingsPreviewViewModel();
  const theme = useTheme();

  return (
    <View
      style={[
        styles.container,
        { backgroundColor: theme.colors.background.canvas },
      ]}
    >
      <TopAppBar title="설정" />

      <ScrollView
        contentContainerStyle={{
          padding: theme.spacing.lg,
          gap: theme.spacing.xl,
        }}
      >
        {model.message ? (
          <StatusBanner title={model.message} status="info" />
        ) : null}

        <NumberStepper
          label="기본 BPM"
          value={model.defaultBpm}
          minimum={30}
          maximum={300}
          step={1}
          isDisabled={false}
          decrementAccessibilityLabel="기본 BPM 감소"
          incrementAccessibilityLabel="기본 BPM 증가"
          onChange={(newVal) => {
            if (newVal > model.defaultBpm) model.incrementDefaultBpm();
            else if (newVal < model.defaultBpm) model.decrementDefaultBpm();
          }}
        />

        <NumberStepper
          label="기준음 A4 (Hz)"
          value={model.referenceA4Hz}
          minimum={410}
          maximum={450}
          step={1}
          isDisabled={false}
          decrementAccessibilityLabel="기준음 감소"
          incrementAccessibilityLabel="기준음 증가"
          onChange={(newVal) => {
            if (newVal > model.referenceA4Hz) model.incrementReference();
            else if (newVal < model.referenceA4Hz) model.decrementReference();
          }}
        />

        <AppButton
          label="메트로놈 소리 고르기"
          intent="secondary"
          size="large"
          isDisabled={!onOpenSoundLibrary}
          isLoading={false}
          accessibilityHint="녹음한 소리를 만들고 선택합니다"
          onPress={() => onOpenSoundLibrary?.()}
        />

        <AppButton
          label="구음 녹음하기"
          intent="secondary"
          size="large"
          isDisabled={!onOpenChantLibrary}
          isLoading={false}
          accessibilityHint="박자를 읽어줄 소리를 직접 녹음합니다"
          onPress={() => onOpenChantLibrary?.()}
        />

        <View style={{ marginTop: theme.spacing.lg }}>
          <AppButton
            label={`화면 켜짐 유지 ${model.keepScreenAwake ? "켜짐" : "꺼짐"}`}
            intent="secondary"
            size="large"
            isDisabled={false}
            isLoading={false}
            onPress={model.toggleKeepScreenAwake}
          />
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
});
