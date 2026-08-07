import React from "react";
import { Image, View, StyleSheet, Text, ScrollView } from "react-native";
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
        <Image
          source={{ uri: model.croppedImageUri }}
          accessibilityLabel="선택한 악보 한 마디"
          resizeMode="contain"
          style={[
            styles.imagePreview,
            {
              backgroundColor: theme.colors.background.surface,
              borderColor: theme.colors.border.subtle,
            },
          ]}
        />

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
            ticksPerBeat={model.ticksPerBeat}
            tokens={model.tokens}
            selectedTokenId={model.selectedTokenId}
            isReadOnly={false}
            onSelectToken={model.selectToken}
            onMoveToken={model.moveToken}
            onSelectEmptyTick={model.selectEmptyTick}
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
          <RhythmPalette onSelect={model.insertSelected} />
        </View>

        <View style={styles.editActions}>
          <AppButton
            label="실행 취소"
            intent="quiet"
            size="small"
            isDisabled={false}
            isLoading={false}
            onPress={model.undo}
          />
          <AppButton
            label="다시 실행"
            intent="quiet"
            size="small"
            isDisabled={false}
            isLoading={false}
            onPress={model.redo}
          />
          <AppButton
            label="선택 삭제"
            intent="destructive"
            size="small"
            isDisabled={!model.selectedTokenId}
            isLoading={false}
            onPress={model.deleteSelected}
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
          label={model.isSaving ? "저장 중" : "저장하고 연습하기"}
          isDisabled={model.status !== "valid" || model.isSaving}
          onPress={model.save}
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
  editActions: {
    flexDirection: "row",
    justifyContent: "space-between",
    gap: 8,
  },
});
