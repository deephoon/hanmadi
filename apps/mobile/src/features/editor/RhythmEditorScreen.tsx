import React from "react";
import { View, StyleSheet, Text, ScrollView } from "react-native";
import {
  TopAppBar,
  PrimaryCTA,
  RhythmTimeline,
  RhythmPalette,
  StatusBanner,
  AppButton,
} from "../../components";
import {
  createRhythmEditorPreviewViewModel,
  type RhythmEditorViewModel,
} from "./viewModel";
import { useTheme } from "../../design-system/ThemeProvider";

export type RhythmEditorScreenProps = {
  readonly viewModel?: RhythmEditorViewModel;
};

export function RhythmEditorScreen({ viewModel }: RhythmEditorScreenProps) {
  const model = viewModel ?? createRhythmEditorPreviewViewModel();
  const theme = useTheme();

  const statusType =
    model.status === "valid"
      ? "success"
      : model.status === "error" ||
          model.status === "overflow" ||
          model.status === "overlap"
        ? "error"
        : "warning";

  return (
    <View
      style={[
        styles.container,
        { backgroundColor: theme.colors.background.canvas },
      ]}
    >
      <TopAppBar title="리듬 만들기" />

      <ScrollView
        contentContainerStyle={{
          padding: theme.spacing.lg,
          gap: theme.spacing.md,
        }}
      >
        {/* Placeholder for Cropped Image preview */}
        <View
          style={[
            styles.imagePreview,
            {
              backgroundColor: theme.colors.background.surface,
              borderColor: theme.colors.border.subtle,
            },
          ]}
        >
          <Text
            style={[
              theme.typography.label,
              { color: theme.colors.content.secondary },
            ]}
          >
            (VisionKit Crop Image Placeholder: {model.croppedImageUri})
          </Text>
        </View>

        <Text
          style={[
            theme.typography.label,
            { color: theme.colors.content.primary },
          ]}
        >
          {model.meterLabel} · {model.capacityTicks - model.remainingTicks}/
          {model.capacityTicks} ticks
        </Text>

        <StatusBanner title={model.statusMessage} status={statusType} />

        <View style={{ height: 120 }}>
          <RhythmTimeline
            capacityTicks={model.capacityTicks}
            ticksPerBeat={240}
            tokens={model.tokens}
            selectedTokenId={null}
            isReadOnly={false}
            onSelectToken={() => {}}
            onMoveToken={() => {}}
            onSelectEmptyTick={() => {}}
          />
        </View>

        <View style={{ marginTop: theme.spacing.xl }}>
          <Text
            style={[
              theme.typography.label,
              {
                color: theme.colors.content.secondary,
                marginBottom: theme.spacing.sm,
              },
            ]}
          >
            음표/쉼표 추가
          </Text>
          <RhythmPalette
            onSelect={(type, duration) => {
              if (type === "note" && duration === 240) {
                model.addQuarterNote();
              }
            }}
          />
        </View>

        {model.status === "incomplete" && (
          <AppButton
            label="남은 박자 쉼표로 채우기"
            intent="secondary"
            size="medium"
            isDisabled={false}
            isLoading={false}
            onPress={model.fillRemainingWithRest}
          />
        )}
      </ScrollView>

      <View style={{ padding: theme.spacing.lg, paddingTop: 0 }}>
        <PrimaryCTA
          label="들어보기"
          isDisabled={model.status !== "valid"}
          onPress={model.preview}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  imagePreview: {
    height: 100,
    borderWidth: 1,
    borderRadius: 8,
    justifyContent: "center",
    alignItems: "center",
    marginBottom: 8,
  },
});
