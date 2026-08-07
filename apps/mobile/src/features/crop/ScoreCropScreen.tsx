import React from "react";
import { View, StyleSheet, Text } from "react-native";
import { StatusBanner, TopAppBar, ImageCropToolbar } from "../../components";
import {
  createScoreCropPreviewViewModel,
  type ScoreCropViewModel,
} from "./viewModel";
import { useTheme } from "../../design-system/ThemeProvider";

export type ScoreCropScreenProps = {
  readonly viewModel?: ScoreCropViewModel;
};

export function ScoreCropScreen({ viewModel }: ScoreCropScreenProps) {
  const model = viewModel ?? createScoreCropPreviewViewModel();
  const theme = useTheme();

  return (
    <View
      style={[
        styles.container,
        { backgroundColor: theme.colors.background.canvas },
      ]}
    >
      <TopAppBar title="한 마디 고르기" onBack={model.cancel} />

      <View style={[styles.content, { padding: theme.spacing.lg }]}>
        <Text
          style={[
            theme.typography.body,
            {
              color: theme.colors.content.secondary,
              textAlign: "center",
              marginBottom: theme.spacing.lg,
            },
          ]}
        >
          원하는 마디를 드래그해서 선택해주세요
        </Text>

        {model.message ? (
          <View style={{ marginBottom: theme.spacing.md }}>
            <StatusBanner
              title={model.message}
              status={model.status === "error" ? "error" : "info"}
            />
          </View>
        ) : null}

        {/* Placeholder for crop area */}
        <View
          style={[
            styles.cropPlaceholder,
            {
              backgroundColor: theme.colors.background.surface,
              borderColor: theme.colors.border.subtle,
            },
          ]}
        >
          <Text
            style={[
              theme.typography.body,
              { color: theme.colors.content.secondary },
            ]}
          >
            (VisionKit Crop Area Placeholder)
          </Text>
        </View>
      </View>

      <ImageCropToolbar
        onRotate={model.rotate}
        onRetry={model.status === "error" ? model.retry : () => {}}
        onConfirm={model.confirm}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  content: {
    flex: 1,
  },
  cropPlaceholder: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 8,
    marginBottom: 24,
    justifyContent: "center",
    alignItems: "center",
  },
});
