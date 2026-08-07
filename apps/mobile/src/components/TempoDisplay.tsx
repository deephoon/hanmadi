import React, { useMemo } from "react";
import { View, Text, StyleSheet } from "react-native";
import type { TempoDisplayProps } from "@hanmadi/design-tokens";
import { useTheme } from "../design-system/ThemeProvider";

export function TempoDisplay({
  bpm,
  label,
  size,
  isChanging,
  testID,
}: TempoDisplayProps) {
  const theme = useTheme();

  const styles = useMemo(
    () =>
      StyleSheet.create({
        container: {
          alignItems: "center",
          justifyContent: "center",
        },
        bpm: {
          ...theme.typography.displayTempo,
          color: isChanging
            ? theme.colors.content.secondary
            : theme.colors.content.primary,
          fontSize:
            size === "prominent"
              ? theme.typography.displayTempo.fontSize
              : theme.typography.headingLarge.fontSize,
        },
        label: {
          ...theme.typography.label,
          color: theme.colors.content.secondary,
          marginTop: theme.spacing.xs,
        },
      }),
    [theme, size, isChanging],
  );

  return (
    <View
      style={styles.container}
      testID={testID}
      accessibilityLabel={`${bpm} ${label}`}
    >
      <Text style={styles.bpm}>{bpm}</Text>
      <Text style={styles.label}>{label}</Text>
    </View>
  );
}
