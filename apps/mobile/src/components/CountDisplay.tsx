import React, { useMemo } from "react";
import { View, Text, StyleSheet } from "react-native";
import type { CountDisplayProps } from "@hanmadi/design-tokens";
import { useTheme } from "../design-system/ThemeProvider";

export function CountDisplay({ count, label, testID }: CountDisplayProps) {
  const theme = useTheme();

  const styles = useMemo(
    () =>
      StyleSheet.create({
        container: {
          alignItems: "center",
          justifyContent: "center",
        },
        count: {
          ...theme.typography.countVoice,
          color: theme.colors.content.primary,
        },
        label: {
          ...theme.typography.label,
          color: theme.colors.content.secondary,
          marginTop: theme.spacing.xs,
        },
      }),
    [theme],
  );

  return (
    <View
      style={styles.container}
      testID={testID}
      accessibilityLabel={label ? `${count} ${label}` : `${count}`}
    >
      <Text style={styles.count}>{count}</Text>
      {label && <Text style={styles.label}>{label}</Text>}
    </View>
  );
}
