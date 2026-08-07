import React, { useMemo } from "react";
import { TouchableOpacity, Text, StyleSheet } from "react-native";
import type { ChoiceChipProps } from "@hanmadi/design-tokens";
import { useTheme } from "../design-system/ThemeProvider";

export function ChoiceChip({
  label,
  isSelected,
  onPress,
  testID,
}: ChoiceChipProps) {
  const theme = useTheme();

  const styles = useMemo(
    () =>
      StyleSheet.create({
        chip: {
          paddingHorizontal: theme.spacing.md,
          paddingVertical: theme.spacing.sm,
          borderRadius: theme.radius.full,
          borderWidth: 1,
          borderColor: isSelected
            ? theme.colors.action.primary
            : theme.colors.border.subtle,
          backgroundColor: isSelected
            ? theme.colors.action.primary
            : theme.colors.background.surface,
          minHeight: theme.touchTarget.minimum,
          alignItems: "center",
          justifyContent: "center",
        },
        text: {
          ...theme.typography.label,
          color: isSelected
            ? theme.colors.content.inverse
            : theme.colors.content.primary,
        },
      }),
    [theme, isSelected],
  );

  return (
    <TouchableOpacity
      style={styles.chip}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected: isSelected }}
      testID={testID}
    >
      <Text style={styles.text}>{label}</Text>
    </TouchableOpacity>
  );
}
