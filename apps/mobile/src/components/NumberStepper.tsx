import React, { useMemo } from "react";
import { View, Text, TouchableOpacity, StyleSheet } from "react-native";
import { Feather } from "@expo/vector-icons";
import type { NumberStepperProps } from "@hanmadi/design-tokens";
import { useTheme } from "../design-system/ThemeProvider";

export function NumberStepper({
  label,
  value,
  minimum,
  maximum,
  step,
  decrementAccessibilityLabel,
  incrementAccessibilityLabel,
  isDisabled,
  onChange,
  testID,
}: NumberStepperProps) {
  const theme = useTheme();

  const styles = useMemo(
    () =>
      StyleSheet.create({
        container: {
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          backgroundColor: theme.colors.background.canvas,
          borderRadius: theme.radius.md,
          padding: theme.spacing.xs,
        },
        button: {
          minHeight: theme.touchTarget.comfortable,
          minWidth: theme.touchTarget.comfortable,
          alignItems: "center",
          justifyContent: "center",
          backgroundColor: theme.colors.background.surface,
          borderRadius: theme.radius.sm,
        },
        buttonDisabled: {
          opacity: 0.5,
        },
        value: {
          ...theme.typography.numeric,
          color: theme.colors.content.primary,
          paddingHorizontal: theme.spacing.md,
        },
      }),
    [theme],
  );

  const canDecrement = !isDisabled && value > minimum;
  const canIncrement = !isDisabled && value < maximum;

  const handleDecrement = () => {
    if (canDecrement) onChange(Math.max(minimum, value - step));
  };

  const handleIncrement = () => {
    if (canIncrement) onChange(Math.min(maximum, value + step));
  };

  return (
    <View
      style={styles.container}
      accessibilityRole="adjustable"
      accessibilityLabel={label}
      accessibilityValue={{ min: minimum, max: maximum, now: value }}
      accessibilityState={{ disabled: isDisabled }}
      accessibilityActions={[{ name: "increment" }, { name: "decrement" }]}
      onAccessibilityAction={({ nativeEvent }) => {
        if (nativeEvent.actionName === "increment") handleIncrement();
        else if (nativeEvent.actionName === "decrement") handleDecrement();
      }}
      testID={testID}
    >
      <TouchableOpacity
        style={[styles.button, !canDecrement && styles.buttonDisabled]}
        onPress={handleDecrement}
        disabled={!canDecrement}
        accessibilityLabel={decrementAccessibilityLabel}
        accessibilityRole="button"
      >
        <Feather
          name="minus"
          size={theme.iconSize.md}
          color={theme.colors.content.primary}
        />
      </TouchableOpacity>

      <Text style={styles.value}>{value}</Text>

      <TouchableOpacity
        style={[styles.button, !canIncrement && styles.buttonDisabled]}
        onPress={handleIncrement}
        disabled={!canIncrement}
        accessibilityLabel={incrementAccessibilityLabel}
        accessibilityRole="button"
      >
        <Feather
          name="plus"
          size={theme.iconSize.md}
          color={theme.colors.content.primary}
        />
      </TouchableOpacity>
    </View>
  );
}
