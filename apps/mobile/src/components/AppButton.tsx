import React, { useMemo } from "react";
import {
  TouchableOpacity,
  Text,
  StyleSheet,
  ActivityIndicator,
} from "react-native";
import type { AppButtonProps } from "@hanmadi/design-tokens";
import { useTheme } from "../design-system/ThemeProvider";
import { Feather } from "@expo/vector-icons";
import { toFeatherIconName } from "./featherIcon";

export function AppButton({
  label,
  accessibilityHint,
  intent,
  size,
  isDisabled,
  isLoading,
  leadingIconName,
  onPress,
  testID,
}: AppButtonProps) {
  const theme = useTheme();

  const styles = useMemo(() => {
    let backgroundColor = "transparent";
    let textColor = theme.colors.action.primary;

    switch (intent) {
      case "primary":
        backgroundColor = theme.colors.action.primary;
        textColor = theme.colors.background.canvas;
        break;
      case "secondary":
        backgroundColor = theme.colors.action.secondary;
        textColor = theme.colors.content.primary;
        break;
      case "destructive":
        backgroundColor = theme.colors.status.error;
        textColor = theme.colors.background.canvas;
        break;
      case "quiet":
        backgroundColor = "transparent";
        textColor = theme.colors.action.primary;
        break;
    }

    if (isDisabled) {
      backgroundColor =
        intent === "quiet" ? "transparent" : theme.colors.action.disabled;
      textColor = theme.colors.content.disabled;
    }

    return StyleSheet.create({
      button: {
        flexDirection: "row",
        alignItems: "center",
        justifyContent: "center",
        borderRadius: theme.radius.full,
        minHeight: theme.touchTarget.minimum,
        paddingHorizontal:
          size === "large"
            ? theme.spacing.xl
            : size === "medium"
              ? theme.spacing.lg
              : theme.spacing.md,
        paddingVertical:
          size === "large"
            ? theme.spacing.lg
            : size === "medium"
              ? theme.spacing.md
              : theme.spacing.sm,
        backgroundColor,
      },
      text: {
        ...theme.typography.label,
        color: textColor,
        marginLeft: leadingIconName ? theme.spacing.sm : 0,
      },
    });
  }, [theme, intent, isDisabled, size, leadingIconName]);

  return (
    <TouchableOpacity
      testID={testID}
      style={styles.button}
      onPress={onPress}
      disabled={isDisabled || isLoading}
      accessibilityLabel={label}
      accessibilityHint={accessibilityHint}
      accessibilityRole="button"
      accessibilityState={{ disabled: isDisabled, busy: isLoading }}
    >
      {isLoading ? (
        <ActivityIndicator color={styles.text.color as string} size="small" />
      ) : (
        <>
          {leadingIconName && (
            <Feather
              name={toFeatherIconName(leadingIconName)}
              size={theme.iconSize.sm}
              color={styles.text.color as string}
            />
          )}
          <Text style={styles.text}>{label}</Text>
        </>
      )}
    </TouchableOpacity>
  );
}
