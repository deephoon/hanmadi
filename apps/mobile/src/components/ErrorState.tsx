import React, { useMemo } from "react";
import { View, Text, StyleSheet } from "react-native";
import type { ErrorStateProps } from "@hanmadi/design-tokens";
import { useTheme } from "../design-system/ThemeProvider";
import { AppButton } from "./AppButton";
import { Feather } from "@expo/vector-icons";

export function ErrorState({
  title,
  message,
  retryLabel,
  onRetry,
  testID,
}: ErrorStateProps) {
  const theme = useTheme();

  const styles = useMemo(() => {
    return StyleSheet.create({
      container: {
        flex: 1,
        justifyContent: "center",
        alignItems: "center",
        padding: theme.spacing.xl,
      },
      icon: {
        marginBottom: theme.spacing.lg,
      },
      title: {
        ...theme.typography.title,
        color: theme.colors.status.error,
        marginBottom: theme.spacing.sm,
        textAlign: "center",
      },
      message: {
        ...theme.typography.body,
        color: theme.colors.content.secondary,
        textAlign: "center",
        marginBottom: retryLabel ? theme.spacing.lg : 0,
      },
    });
  }, [theme, retryLabel]);

  return (
    <View testID={testID} style={styles.container}>
      <Feather
        name="alert-circle"
        size={theme.iconSize.lg * 2}
        color={theme.colors.status.error}
        style={styles.icon}
      />
      <Text style={styles.title}>{title}</Text>
      <Text style={styles.message}>{message}</Text>
      {retryLabel && onRetry && (
        <AppButton
          label={retryLabel}
          intent="primary"
          size="medium"
          isDisabled={false}
          isLoading={false}
          onPress={onRetry}
        />
      )}
    </View>
  );
}
