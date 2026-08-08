import React from "react";
import {
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";

import {
  AppButton,
  EmptyState,
  LoadingState,
  PrimaryCTA,
  StatusBanner,
  TopAppBar,
  TrimSlider,
} from "../../components";
import { useTheme } from "../../design-system/ThemeProvider";
import {
  createSoundLibraryPreviewViewModel,
  type SoundLibraryViewModel,
} from "./viewModel";

export type SoundLibraryScreenProps = {
  readonly viewModel?: SoundLibraryViewModel;
  readonly onBack?: () => void;
};

export function SoundLibraryScreen({
  viewModel,
  onBack,
}: SoundLibraryScreenProps) {
  const model = viewModel ?? createSoundLibraryPreviewViewModel();
  const theme = useTheme();

  const isRecording = model.status === "recording";
  const isSaving = model.status === "saving";
  const recorded = model.sounds.filter((sound) => sound.kind === "recorded");

  return (
    <View
      style={[
        styles.container,
        { backgroundColor: theme.colors.background.canvas },
      ]}
    >
      {onBack ? (
        <TopAppBar title="메트로놈 소리" onBack={onBack} />
      ) : (
        <TopAppBar title="메트로놈 소리" />
      )}

      {model.status === "loading" ? (
        <LoadingState
          accessibilityLabel="소리 목록 불러오는 중"
          message="소리 목록을 불러오고 있습니다."
        />
      ) : (
        <ScrollView
          style={{ flex: 1 }}
          contentContainerStyle={{
            padding: theme.spacing.lg,
            gap: theme.spacing.md,
            flexGrow: 1,
          }}
        >
          {model.message ? (
            <StatusBanner
              title={model.message}
              status={model.status === "error" ? "error" : "info"}
            />
          ) : null}

          {model.sounds.map((sound) => (
            <TouchableOpacity
              key={sound.id}
              accessibilityRole="radio"
              accessibilityState={{ selected: sound.isSelected }}
              accessibilityLabel={`${sound.name}${sound.isSelected ? ", 사용 중" : ""}`}
              onPress={() => void model.select(sound.id)}
              style={[
                styles.row,
                {
                  padding: theme.spacing.md,
                  borderRadius: theme.radius.md,
                  backgroundColor: sound.isSelected
                    ? theme.colors.background.elevated
                    : theme.colors.background.surface,
                  borderColor: sound.isSelected
                    ? theme.colors.border.strong
                    : theme.colors.border.subtle,
                  borderWidth: 1,
                },
              ]}
            >
              <Text style={{ color: theme.colors.content.primary }}>
                {sound.name}
              </Text>

              {sound.kind === "recorded" ? (
                <View style={{ gap: theme.spacing.md }}>
                  <View style={{ flexDirection: "row", gap: theme.spacing.sm }}>
                    <AppButton
                      label="듣기"
                      intent="secondary"
                      size="small"
                      isDisabled={isRecording || isSaving}
                      isLoading={false}
                      accessibilityHint={`${sound.name} 미리 듣기`}
                      onPress={() => void model.preview(sound.id)}
                    />
                    <AppButton
                      label="삭제"
                      intent="destructive"
                      size="small"
                      isDisabled={isRecording || isSaving}
                      isLoading={false}
                      accessibilityHint={`${sound.name} 삭제`}
                      onPress={() => void model.remove(sound.id)}
                    />
                  </View>
                  {sound.durationMs !== undefined && sound.durationMs > 0 ? (
                    <TrimSlider
                      durationMs={sound.durationMs}
                      trimStartMs={sound.trimStartMs ?? 0}
                      onChange={(newStart) =>
                        void model.updateTrim(sound.id, newStart)
                      }
                    />
                  ) : null}
                </View>
              ) : null}
            </TouchableOpacity>
          ))}

          {recorded.length === 0 ? (
            <EmptyState
              title="녹음한 소리가 없습니다"
              message="원하는 소리를 직접 녹음해 메트로놈 음으로 사용할 수 있습니다."
            />
          ) : null}
        </ScrollView>
      )}

      <View style={{ padding: theme.spacing.lg, gap: theme.spacing.sm }}>
        {isRecording ? (
          <Text
            accessibilityLiveRegion="polite"
            style={[
              theme.typography.title,
              { color: theme.colors.content.primary, textAlign: "center" },
            ]}
          >
            녹음 중 {model.recordingSeconds}초
          </Text>
        ) : null}

        <PrimaryCTA
          label={
            isSaving
              ? "저장 중"
              : isRecording
                ? "녹음 멈추기"
                : "새 소리 녹음하기"
          }
          isDisabled={isSaving || model.status === "loading"}
          onPress={() =>
            void (isRecording ? model.stopRecording() : model.startRecording())
          }
        />

        {isRecording ? (
          <AppButton
            label="취소"
            intent="quiet"
            size="medium"
            isDisabled={false}
            isLoading={false}
            onPress={() => void model.cancelRecording()}
          />
        ) : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  row: {
    alignItems: "center",
    flexDirection: "row",
    justifyContent: "space-between",
    minHeight: 56,
  },
});
