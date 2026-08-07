import React from "react";
import {
  View,
  StyleSheet,
  Text,
  ScrollView,
  TouchableOpacity,
} from "react-native";
import {
  TopAppBar,
  StatusBanner,
  EmptyState,
  PrimaryCTA,
  IconButton,
} from "../../components";
import {
  createMeasureLibraryPreviewViewModel,
  type MeasureLibraryViewModel,
} from "./viewModel";
import { useTheme } from "../../design-system/ThemeProvider";

export type MeasureLibraryScreenProps = {
  readonly viewModel?: MeasureLibraryViewModel;
};

export function MeasureLibraryScreen({ viewModel }: MeasureLibraryScreenProps) {
  const model = viewModel ?? createMeasureLibraryPreviewViewModel();
  const theme = useTheme();

  return (
    <View
      style={[
        styles.container,
        { backgroundColor: theme.colors.background.canvas },
      ]}
    >
      <TopAppBar title="내 마디" />

      <ScrollView
        contentContainerStyle={{
          padding: theme.spacing.lg,
          gap: theme.spacing.md,
        }}
      >
        {model.message ? (
          <StatusBanner
            title={model.message}
            status={model.status === "error" ? "error" : "info"}
          />
        ) : null}

        {model.status === "empty" ? (
          <View style={{ marginTop: theme.spacing.xxl }}>
            <EmptyState
              title="저장된 마디가 없습니다"
              message="새로운 마디를 촬영하여 저장해보세요."
            />
          </View>
        ) : (
          model.cards.map((card) => (
            <View
              key={card.id}
              style={[
                styles.card,
                {
                  backgroundColor: theme.colors.background.surface,
                  borderColor: theme.colors.border.subtle,
                  padding: theme.spacing.lg,
                },
              ]}
            >
              <TouchableOpacity
                style={{ flex: 1 }}
                onPress={() => model.openCard(card.id)}
                accessibilityRole="button"
                accessibilityLabel={`${card.title}, ${card.bpm} BPM, ${card.meterLabel}`}
              >
                <Text
                  style={[
                    theme.typography.title,
                    {
                      color: theme.colors.content.primary,
                      marginBottom: theme.spacing.xs,
                    },
                  ]}
                >
                  {card.title}
                </Text>
                <Text
                  style={[
                    theme.typography.label,
                    { color: theme.colors.content.secondary },
                  ]}
                >
                  {card.bpm} BPM · {card.meterLabel}
                </Text>
              </TouchableOpacity>
              <IconButton
                iconName="trash-2"
                intent="destructive"
                size="medium"
                isDisabled={false}
                accessibilityLabel="삭제"
                onPress={() => model.deleteCard(card.id)}
              />
            </View>
          ))
        )}

        {model.status === "error" ? (
          <View style={{ marginTop: theme.spacing.xl }}>
            <PrimaryCTA label="다시 시도" onPress={model.retry} />
          </View>
        ) : null}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  card: {
    flexDirection: "row",
    alignItems: "center",
    borderWidth: 1,
    borderRadius: 12,
  },
});
