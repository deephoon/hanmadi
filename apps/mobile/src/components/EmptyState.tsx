import React, { useMemo } from "react";
import { View, Text, StyleSheet } from "react-native";
import type { EmptyStateProps } from "@hanmadi/design-tokens";
import { useTheme } from "../design-system/ThemeProvider";
import { AppButton } from "./AppButton";
import { Feather } from "@expo/vector-icons";

export function EmptyState({
  title,
  message,
  actionLabel,
  onAction,
  testID,
}: EmptyStateProps) {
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
        color: theme.colors.content.primary,
        marginBottom: theme.spacing.sm,
        textAlign: "center",
      },
      message: {
        ...theme.typography.body,
        color: theme.colors.content.secondary,
        textAlign: "center",
        marginBottom: actionLabel ? theme.spacing.lg : 0,
      },
    });
  }, [theme, actionLabel]);

  return (
    <View testID={testID} style={styles.container}>
      <Feather
        name="inbox"
        size={theme.iconSize.lg * 2}
        color={theme.colors.content.disabled}
        style={styles.icon}
      />
      <Text style={styles.title}>{title}</Text>
      <Text style={styles.message}>{message}</Text>
      {actionLabel && onAction && (
        <AppButton
          label={actionLabel}
          intent="primary"
          size="medium"
          isDisabled={false}
          isLoading={false}
          onPress={onAction}
        />
      )}
    </View>
  );
}
