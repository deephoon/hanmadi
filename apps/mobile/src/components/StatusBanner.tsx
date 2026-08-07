import React, { useMemo } from "react";
import { View, Text, StyleSheet } from "react-native";
import type { StatusBannerProps } from "@hanmadi/design-tokens";
import { useTheme } from "../design-system/ThemeProvider";
import { Feather } from "@expo/vector-icons";
import { AppButton } from "./AppButton";

export function StatusBanner({
  status,
  title,
  message,
  actionLabel,
  onAction,
  testID,
}: StatusBannerProps) {
  const theme = useTheme();

  const statusColor = useMemo(() => {
    switch (status) {
      case "success":
        return theme.colors.status.success;
      case "warning":
        return theme.colors.status.warning;
      case "error":
        return theme.colors.status.error;
      case "info":
      default:
        return theme.colors.status.info;
    }
  }, [status, theme]);

  const iconName = useMemo(() => {
    switch (status) {
      case "success":
        return "check-circle";
      case "warning":
        return "alert-triangle";
      case "error":
        return "x-circle";
      case "info":
      default:
        return "info";
    }
  }, [status]);

  const styles = useMemo(() => {
    return StyleSheet.create({
      container: {
        flexDirection: "row",
        padding: theme.spacing.md,
        backgroundColor: theme.colors.background.surface,
        borderRadius: theme.radius.md,
        borderLeftWidth: 4,
        borderLeftColor: statusColor,
        marginVertical: theme.spacing.sm,
      },
      iconContainer: {
        marginRight: theme.spacing.md,
        paddingTop: theme.spacing.xs,
      },
      content: {
        flex: 1,
      },
      title: {
        ...theme.typography.label,
        color: theme.colors.content.primary,
        marginBottom: message ? theme.spacing.xs : 0,
      },
      message: {
        ...theme.typography.body,
        color: theme.colors.content.secondary,
        marginBottom: actionLabel ? theme.spacing.sm : 0,
      },
      actionContainer: {
        alignSelf: "flex-start",
      },
    });
  }, [theme, statusColor, message, actionLabel]);

  return (
    <View testID={testID} style={styles.container}>
      <View style={styles.iconContainer}>
        <Feather name={iconName} size={theme.iconSize.md} color={statusColor} />
      </View>
      <View style={styles.content}>
        <Text style={styles.title}>{title}</Text>
        {message && <Text style={styles.message}>{message}</Text>}
        {actionLabel && onAction && (
          <View style={styles.actionContainer}>
            <AppButton
              label={actionLabel}
              intent="quiet"
              size="small"
              isDisabled={false}
              isLoading={false}
              onPress={onAction}
            />
          </View>
        )}
      </View>
    </View>
  );
}
