import React, { useMemo } from "react";
import { View, Text, TouchableOpacity, StyleSheet } from "react-native";
import type { SegmentedControlProps } from "@hanmadi/design-tokens";
import { useTheme } from "../design-system/ThemeProvider";

export function SegmentedControl<Value extends string>({
  label,
  options,
  value,
  onChange,
  testID,
}: SegmentedControlProps<Value>) {
  const theme = useTheme();

  const styles = useMemo(
    () =>
      StyleSheet.create({
        container: {
          flexDirection: "row",
          backgroundColor: theme.colors.background.canvas,
          borderRadius: theme.radius.md,
          padding: theme.spacing.xs,
        },
        option: {
          flex: 1,
          alignItems: "center",
          justifyContent: "center",
          paddingVertical: theme.spacing.sm,
          borderRadius: theme.radius.sm,
          minHeight: theme.touchTarget.minimum,
        },
        selectedOption: {
          backgroundColor: theme.colors.background.surface,
          shadowColor: theme.shadow.surface.color,
          shadowOffset: {
            width: theme.shadow.surface.offsetX,
            height: theme.shadow.surface.offsetY,
          },
          shadowOpacity: theme.shadow.surface.opacity,
          shadowRadius: theme.shadow.surface.radius,
          elevation: theme.shadow.surface.elevation,
        },
        text: {
          ...theme.typography.label,
          color: theme.colors.content.secondary,
        },
        selectedText: {
          color: theme.colors.content.primary,
          fontWeight: "bold",
        },
        disabledText: {
          color: theme.colors.content.disabled,
        },
      }),
    [theme],
  );

  return (
    <View
      accessibilityRole="radiogroup"
      accessibilityLabel={label}
      style={styles.container}
      testID={testID}
    >
      {options.map((option) => {
        const isSelected = option.value === value;
        return (
          <TouchableOpacity
            key={option.value}
            style={[styles.option, isSelected && styles.selectedOption]}
            onPress={() => onChange(option.value)}
            disabled={option.isDisabled}
            accessibilityRole="radio"
            accessibilityState={{
              selected: isSelected,
              disabled: option.isDisabled,
            }}
          >
            <Text
              style={[
                styles.text,
                isSelected && styles.selectedText,
                option.isDisabled && styles.disabledText,
              ]}
            >
              {option.label}
            </Text>
          </TouchableOpacity>
        );
      })}
    </View>
  );
}
