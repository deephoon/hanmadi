import React from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";

import {
  AppButton,
  LoadingState,
  StatusBanner,
  TopAppBar,
  TrimSlider,
} from "../../components";
import { useTheme } from "../../design-system/ThemeProvider";
import {
  createChantLibraryPreviewViewModel,
  type ChantLibraryViewModel,
} from "./viewModel";

export type ChantLibraryScreenProps = {
  readonly viewModel?: ChantLibraryViewModel;
  readonly onBack?: () => void;
};

export function ChantLibraryScreen({
  viewModel,
  onBack,
}: ChantLibraryScreenProps) {
  const model = viewModel ?? createChantLibraryPreviewViewModel();
  const theme = useTheme();

  const isBusy = model.status === "recording" || model.status === "saving";
  const recordedCount = model.syllables.filter(
    (item) => item.isRecorded,
  ).length;

  return (
    <View
      style={[
        styles.container,
        { backgroundColor: theme.colors.background.canvas },
      ]}
    >
      {onBack ? (
        <TopAppBar title="구음 녹음" onBack={onBack} />
      ) : (
        <TopAppBar title="구음 녹음" />
      )}

      {model.status === "loading" ? (
        <LoadingState
          accessibilityLabel="구음 목록 불러오는 중"
          message="녹음한 구음을 불러오고 있습니다."
        />
      ) : (
        <ScrollView
          style={{ flex: 1 }}
          contentContainerStyle={{
            padding: theme.spacing.lg,
            gap: theme.spacing.md,
          }}
        >
          <Text
            style={[
              theme.typography.label,
              { color: theme.colors.content.secondary },
            ]}
          >
            박자를 읽어줄 소리를 직접 녹음합니다. {model.syllables.length}개 중{" "}
            {recordedCount}개 녹음했습니다.
          </Text>

          {model.message ? (
            <StatusBanner
              title={model.message}
              status={model.status === "error" ? "error" : "info"}
            />
          ) : null}

          {model.syllables.map((item) => {
            const isRecordingThis = model.recordingSyllable === item.syllable;

            return (
              <View
                key={item.syllable}
                style={[
                  styles.row,
                  {
                    padding: theme.spacing.md,
                    borderRadius: theme.radius.md,
                    gap: theme.spacing.sm,
                    backgroundColor: item.isRecorded
                      ? theme.colors.background.elevated
                      : theme.colors.background.surface,
                    borderColor: isRecordingThis
                      ? theme.colors.border.strong
                      : theme.colors.border.subtle,
                    borderWidth: 1,
                  },
                ]}
              >
                <View style={styles.heading}>
                  <Text
                    accessibilityLabel={`${item.syllable}${item.isRecorded ? ", 녹음됨" : ", 녹음 없음"}`}
                    style={[
                      theme.typography.title,
                      { color: theme.colors.content.primary },
                    ]}
                  >
                    {item.syllable}
                  </Text>

                  <View style={{ flexDirection: "row", gap: theme.spacing.sm }}>
                    {item.isRecorded ? (
                      <AppButton
                        label="듣기"
                        intent="secondary"
                        size="small"
                        isDisabled={isBusy}
                        isLoading={false}
                        accessibilityHint={`${item.syllable} 미리 듣기`}
                        onPress={() => void model.preview(item.syllable)}
                      />
                    ) : null}

                    <AppButton
                      label={
                        isRecordingThis
                          ? "멈추기"
                          : item.isRecorded
                            ? "다시 녹음"
                            : "녹음"
                      }
                      intent={isRecordingThis ? "destructive" : "secondary"}
                      size="small"
                      isDisabled={isBusy && !isRecordingThis}
                      isLoading={false}
                      accessibilityHint={`${item.syllable} 녹음`}
                      onPress={() =>
                        void (isRecordingThis
                          ? model.stopRecording()
                          : model.startRecording(item.syllable))
                      }
                    />
                  </View>
                </View>

                {isRecordingThis ? (
                  <Text
                    accessibilityLiveRegion="polite"
                    style={[
                      theme.typography.label,
                      { color: theme.colors.content.secondary },
                    ]}
                  >
                    녹음 중 {model.recordingSeconds}초
                  </Text>
                ) : null}

                {item.isRecorded &&
                item.durationMs !== undefined &&
                item.durationMs > 0 ? (
                  <TrimSlider
                    durationMs={item.durationMs}
                    trimStartMs={item.trimStartMs ?? 0}
                    onChange={(newStart) =>
                      void model.updateTrim(item.syllable, newStart)
                    }
                  />
                ) : null}
              </View>
            );
          })}
        </ScrollView>
      )}

      {model.recordingSyllable !== null ? (
        <View style={{ padding: theme.spacing.lg }}>
          <AppButton
            label="취소"
            intent="quiet"
            size="medium"
            isDisabled={false}
            isLoading={false}
            onPress={() => void model.cancelRecording()}
          />
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  row: {
    minHeight: 56,
  },
  heading: {
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "space-between",
  },
});
