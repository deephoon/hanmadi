import React from "react";
import {
  View,
  StyleSheet,
  TouchableOpacity,
  Text,
  ScrollView,
} from "react-native";
import type { RhythmPaletteProps } from "@hanmadi/design-tokens";
import { useTheme } from "../design-system/ThemeProvider";
import { Feather } from "@expo/vector-icons";
import { toFeatherIconName } from "./featherIcon";

export function RhythmPalette({ testID, onSelect }: RhythmPaletteProps) {
  const theme = useTheme();

  const options = [
    { label: "♩", durationTicks: 4, type: "note" as const },
    { label: "♪", durationTicks: 2, type: "note" as const },
    { label: "♬", durationTicks: 1, type: "note" as const },
    { label: "Rest", icon: "pause", durationTicks: 4, type: "rest" as const },
    { label: "Rest", icon: "pause", durationTicks: 2, type: "rest" as const },
  ];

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
        {options.map((opt, i) => (
          <TouchableOpacity
            key={i}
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
          >
            {opt.icon ? (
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
