import React, { useMemo } from "react";
import { TouchableOpacity, StyleSheet } from "react-native";
import type { IconButtonProps } from "@hanmadi/design-tokens";
import { useTheme } from "../design-system/ThemeProvider";
import { Feather } from "@expo/vector-icons";
import { toFeatherIconName } from "./featherIcon";

export function IconButton({
  iconName,
  accessibilityLabel,
  accessibilityHint,
  intent,
  size,
  isDisabled,
  onPress,
  testID,
}: IconButtonProps) {
  const theme = useTheme();

  const iconSize =
    size === "large"
      ? theme.iconSize.lg
      : size === "medium"
        ? theme.iconSize.md
        : theme.iconSize.sm;
  const color = isDisabled
    ? theme.colors.content.disabled
    : intent === "destructive"
      ? theme.colors.status.error
      : theme.colors.content.primary;

  const styles = useMemo(() => {
    return StyleSheet.create({
      button: {
        minWidth: theme.touchTarget.minimum,
        minHeight: theme.touchTarget.minimum,
        alignItems: "center",
        justifyContent: "center",
      },
    });
  }, [theme]);

  return (
    <TouchableOpacity
      testID={testID}
      style={styles.button}
      onPress={onPress}
      disabled={isDisabled}
      accessibilityLabel={accessibilityLabel}
      accessibilityHint={accessibilityHint}
      accessibilityRole="button"
      accessibilityState={{ disabled: isDisabled }}
    >
      <Feather
        name={toFeatherIconName(iconName)}
        size={iconSize}
        color={color}
      />
    </TouchableOpacity>
  );
}
