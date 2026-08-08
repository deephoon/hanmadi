import React from "react";
import { View, Text, StyleSheet, ScrollView } from "react-native";
import {
  AppButton,
  IconButton,
  PrimaryCTA,
  StatusBanner,
  EmptyState,
} from "../../components";
import {
  createPracticeHomePreviewViewModel,
  type PracticeHomeViewModel,
} from "./viewModel";
import { useTheme } from "../../design-system/ThemeProvider";

export type PracticeHomeScreenProps = {
  readonly viewModel?: PracticeHomeViewModel;
};

import { SafeAreaView } from "react-native-safe-area-context";

export function PracticeHomeScreen({ viewModel }: PracticeHomeScreenProps) {
  const model = viewModel ?? createPracticeHomePreviewViewModel();
  const theme = useTheme();

  return (
    <SafeAreaView
      style={{ flex: 1, backgroundColor: theme.colors.background.canvas }}
      edges={["top"]}
    >
      <ScrollView
        contentContainerStyle={[
          styles.container,
          {
            padding: theme.spacing.lg,
          },
        ]}
      >
        <View
          style={{
            alignItems: "flex-end",
            marginTop: theme.spacing.lg,
          }}
        >
          <IconButton
            iconName="settings"
            accessibilityLabel="설정"
            accessibilityHint="메트로놈 소리와 기본값을 바꿉니다"
            intent="default"
            size="medium"
            isDisabled={false}
            onPress={model.openSettings}
          />
        </View>

        <View
          style={{
            marginBottom: theme.spacing.xl,
            marginTop: theme.spacing.md,
          }}
        >
          <Text
            style={[
              theme.typography.headingLarge,
              { color: theme.colors.content.primary },
            ]}
          >
            어려운 한 마디만{"\n"}찍어보세요
          </Text>
          <Text
            style={[
              theme.typography.body,
              {
                color: theme.colors.content.secondary,
                marginTop: theme.spacing.sm,
              },
            ]}
          >
            박자를 듣고, 따라 하고, 반복할 수 있어요
          </Text>
        </View>

        <View style={{ marginBottom: theme.spacing.xl }}>
          <PrimaryCTA label="악보 한 마디 찍기" onPress={model.startCapture} />
        </View>

        {model.message ? (
          <View style={{ marginBottom: theme.spacing.lg }}>
            <StatusBanner
              title={model.message}
              status={model.status === "error" ? "error" : "info"}
            />
          </View>
        ) : null}

        <View style={{ flex: 1, gap: theme.spacing.md }}>
          <View
            style={{
              flexDirection: "row",
              justifyContent: "space-between",
              alignItems: "center",
            }}
          >
            <Text
              style={[
                theme.typography.title,
                { color: theme.colors.content.primary },
              ]}
            >
              최근 연습
            </Text>
            <AppButton
              label="내 마디"
              intent="quiet"
              size="small"
              isDisabled={false}
              isLoading={false}
              onPress={model.openLibrary}
            />
          </View>

          {model.status === "empty" ? (
            <EmptyState
              title="저장된 마디가 없습니다"
              message="새로운 마디를 촬영하여 연습을 시작해보세요."
            />
          ) : (
            model.recentCards
              .slice(0, 3)
              .map((card) => (
                <AppButton
                  key={card.id}
                  label={`${card.title} · ${card.bpm} BPM · ${card.meterLabel}`}
                  intent="secondary"
                  size="medium"
                  isDisabled={false}
                  isLoading={false}
                  onPress={() => model.openCard(card.id)}
                />
              ))
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flexGrow: 1,
  },
});
