import React from "react";
import {
  View,
  StyleSheet,
  TouchableOpacity,
  Text,
  ScrollView,
} from "react-native";
import type { RhythmPaletteProps } from "@hanmadi/design-tokens";
import { RHYTHM_DURATIONS } from "@hanmadi/domain";
import { useTheme } from "../design-system/ThemeProvider";
import { Feather } from "@expo/vector-icons";
import { toFeatherIconName } from "./featherIcon";

const OPTIONS = [
  {
    label: "♩",
    accessibilityLabel: "4분음표",
    durationTicks: RHYTHM_DURATIONS.quarter,
    type: "note" as const,
  },
  {
    label: "♪",
    accessibilityLabel: "8분음표",
    durationTicks: RHYTHM_DURATIONS.eighth,
    type: "note" as const,
  },
  {
    label: "♬",
    accessibilityLabel: "16분음표",
    durationTicks: RHYTHM_DURATIONS.sixteenth,
    type: "note" as const,
  },
  {
    label: "♩.",
    accessibilityLabel: "점4분음표",
    durationTicks: RHYTHM_DURATIONS.dottedQuarter,
    type: "note" as const,
  },
  {
    label: "³♪",
    accessibilityLabel: "셋잇단음표",
    durationTicks: RHYTHM_DURATIONS.tripletEighth,
    type: "note" as const,
  },
  {
    label: "Rest",
    accessibilityLabel: "4분쉼표",
    icon: "pause",
    durationTicks: RHYTHM_DURATIONS.quarter,
    type: "rest" as const,
  },
  {
    label: "Rest",
    accessibilityLabel: "8분쉼표",
    icon: "pause",
    durationTicks: RHYTHM_DURATIONS.eighth,
    type: "rest" as const,
  },
] as const;

export function RhythmPalette({ testID, onSelect }: RhythmPaletteProps) {
  const theme = useTheme();

  return (
    <View
      testID={testID}
      style={[
        styles.container,
        {
          padding: theme.spacing.md,
          backgroundColor: theme.colors.background.elevated,
          borderTopColor: theme.colors.border.subtle,
        },
      ]}
    >
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {OPTIONS.map((opt) => (
          <TouchableOpacity
            key={opt.accessibilityLabel}
            style={[
              styles.optionButton,
              {
                minWidth: theme.touchTarget.comfortable,
                minHeight: theme.touchTarget.comfortable,
                backgroundColor: theme.colors.background.surface,
                borderColor: theme.colors.border.subtle,
                borderRadius: theme.radius.md,
                marginRight: theme.spacing.sm,
              },
            ]}
            onPress={() => onSelect(opt.type, opt.durationTicks)}
            accessibilityRole="button"
            accessibilityLabel={opt.accessibilityLabel}
          >
            {"icon" in opt ? (
              <Feather
                name={toFeatherIconName(opt.icon)}
                size={theme.iconSize.md}
                color={theme.colors.content.secondary}
              />
            ) : (
              <Text
                style={{
                  fontFamily: theme.typography.title.fontFamily,
                  fontSize: theme.typography.title.fontSize,
                  color: theme.colors.content.primary,
                }}
              >
                {opt.label}
              </Text>
            )}
          </TouchableOpacity>
        ))}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    borderTopWidth: 1,
  },
  scrollContent: {
    alignItems: "center",
  },
  optionButton: {
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
});
