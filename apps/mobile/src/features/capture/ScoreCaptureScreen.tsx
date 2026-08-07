import React from "react";
import { View, Text, StyleSheet } from "react-native";
import {
  AppButton,
  PrimaryCTA,
  StatusBanner,
  PermissionState,
  TopAppBar,
} from "../../components";
import {
  createScoreCapturePreviewViewModel,
  type ScoreCaptureViewModel,
} from "./viewModel";
import { useTheme } from "../../design-system/ThemeProvider";

export type ScoreCaptureScreenProps = {
  readonly viewModel?: ScoreCaptureViewModel;
};

export function ScoreCaptureScreen({ viewModel }: ScoreCaptureScreenProps) {
  const model = viewModel ?? createScoreCapturePreviewViewModel();
  const theme = useTheme();
  const isPermissionBlocked = model.status === "permission-blocked";
  const isPermissionDenied = model.status === "permission-denied";

  return (
    <View
      style={[
        styles.container,
        { backgroundColor: theme.colors.background.canvas },
      ]}
    >
      <TopAppBar title="사진 촬영" onBack={model.cancel} />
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
          한 마디가 화면 안에 들어오게 찍어주세요
        </Text>

        {model.message ? (
          <View style={{ marginBottom: theme.spacing.md }}>
            <StatusBanner
              title={model.message}
              status={model.status === "error" ? "error" : "warning"}
            />
          </View>
        ) : null}

        {isPermissionBlocked || isPermissionDenied ? (
          <PermissionState
            permission="camera"
            status={isPermissionBlocked ? "blocked" : "denied"}
            title="카메라 권한이 필요합니다"
            message="악보를 촬영하기 위해 카메라 접근 권한을 허용해주세요."
            actionLabel="설정 열기"
            onAction={model.openSettings}
          />
        ) : (
          <View
            style={[
              styles.cameraPlaceholder,
              {
                backgroundColor: theme.colors.background.surface,
                borderColor: theme.colors.border.subtle,
              },
            ]}
          />
        )}

        <View style={[styles.actions, { gap: theme.spacing.md }]}>
          {!isPermissionBlocked && !isPermissionDenied && (
            <PrimaryCTA
              label={
                model.status === "capturing" ? "카메라 여는 중" : "사진 찍기"
              }
              isDisabled={model.status === "capturing"}
              onPress={model.capture}
            />
          )}
          <AppButton
            label="사진 보관함에서 선택"
            intent="secondary"
            size="large"
            isDisabled={false}
            isLoading={false}
            onPress={model.chooseFromLibrary}
          />
        </View>
      </View>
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
  cameraPlaceholder: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 8,
    marginBottom: 24,
  },
  actions: {
    marginTop: "auto",
  },
});
