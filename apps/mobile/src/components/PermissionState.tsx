import React, { useMemo } from "react";
import { View, Text, StyleSheet } from "react-native";
import type { PermissionStateProps } from "@hanmadi/design-tokens";
import { useTheme } from "../design-system/ThemeProvider";
import { AppButton } from "./AppButton";
import { Feather } from "@expo/vector-icons";

export function PermissionState({
  permission,
  status,
  title,
  message,
  actionLabel,
  onAction,
  testID,
}: PermissionStateProps) {
  const theme = useTheme();

  const iconName = useMemo(() => {
    switch (permission) {
      case "camera":
        return "camera";
      case "microphone":
        return "mic";
      case "photoLibrary":
        return "image";
      default:
        return "lock";
    }
  }, [permission]);

  const iconColor =
    status === "denied" || status === "blocked"
      ? theme.colors.status.error
      : theme.colors.content.primary;

  const styles = useMemo(() => {
    return StyleSheet.create({
      container: {
        flex: 1,
        justifyContent: "center",
        alignItems: "center",
        padding: theme.spacing.xl,
      },
      iconContainer: {
        marginBottom: theme.spacing.lg,
        padding: theme.spacing.lg,
        borderRadius: theme.radius.full,
        backgroundColor: theme.colors.background.surface,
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
        marginBottom: theme.spacing.xl,
      },
    });
  }, [theme]);

  return (
    <View testID={testID} style={styles.container}>
      <View style={styles.iconContainer}>
        <Feather
          name={iconName}
          size={theme.iconSize.lg * 2}
          color={iconColor}
        />
      </View>
      <Text style={styles.title}>{title}</Text>
      <Text style={styles.message}>{message}</Text>
      <AppButton
        label={actionLabel}
        intent={status === "blocked" ? "secondary" : "primary"}
        size="large"
        isDisabled={false}
        isLoading={status === "requesting"}
        onPress={onAction}
      />
    </View>
  );
}
