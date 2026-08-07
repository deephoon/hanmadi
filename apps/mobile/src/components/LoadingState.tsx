import React, { useMemo } from "react";
import { View, Text, ActivityIndicator, StyleSheet } from "react-native";
import type { LoadingStateProps } from "@hanmadi/design-tokens";
import { useTheme } from "../design-system/ThemeProvider";

export function LoadingState({
  accessibilityLabel,
  message,
  testID,
}: LoadingStateProps) {
  const theme = useTheme();

  const styles = useMemo(() => {
    return StyleSheet.create({
      container: {
        flex: 1,
        justifyContent: "center",
        alignItems: "center",
        padding: theme.spacing.lg,
      },
      message: {
        ...theme.typography.body,
        color: theme.colors.content.secondary,
        marginTop: theme.spacing.md,
        textAlign: "center",
      },
    });
  }, [theme]);

  return (
    <View
      testID={testID}
      style={styles.container}
      accessibilityLabel={accessibilityLabel}
      accessibilityRole="progressbar"
    >
      <ActivityIndicator size="large" color={theme.colors.action.primary} />
      {message ? <Text style={styles.message}>{message}</Text> : null}
    </View>
  );
}
