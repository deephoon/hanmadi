import React from "react";
import { View, StyleSheet, TouchableOpacity } from "react-native";
import type { ImageCropToolbarProps } from "@hanmadi/design-tokens";
import { useTheme } from "../design-system/ThemeProvider";
import { Feather } from "@expo/vector-icons";

export function ImageCropToolbar({
  testID,
  onRotate,
  onRetry,
  onConfirm,
}: ImageCropToolbarProps) {
  const theme = useTheme();

  return (
    <View
      testID={testID}
      style={[
        styles.container,
        {
          padding: theme.spacing.md,
          backgroundColor: theme.colors.background.elevated,
          paddingBottom: theme.spacing.xl, // Extra padding for bottom safe area usually
        },
      ]}
    >
      <TouchableOpacity
        style={[
          styles.button,
          {
            minWidth: theme.touchTarget.comfortable,
            minHeight: theme.touchTarget.comfortable,
          },
        ]}
        onPress={onRetry}
        accessibilityLabel="Retry"
      >
        <Feather
          name="x"
          size={theme.iconSize.lg}
          color={theme.colors.content.primary}
        />
      </TouchableOpacity>

      <TouchableOpacity
        style={[
          styles.button,
          {
            minWidth: theme.touchTarget.comfortable,
            minHeight: theme.touchTarget.comfortable,
          },
        ]}
        onPress={onRotate}
        accessibilityLabel="Rotate"
      >
        <Feather
          name="rotate-cw"
          size={theme.iconSize.lg}
          color={theme.colors.content.primary}
        />
      </TouchableOpacity>

      <TouchableOpacity
        style={[
          styles.button,
          styles.primaryButton,
          {
            minWidth: theme.touchTarget.comfortable,
            minHeight: theme.touchTarget.comfortable,
            backgroundColor: theme.colors.action.primary,
            borderRadius: theme.radius.full,
            paddingHorizontal: theme.spacing.xl,
          },
        ]}
        onPress={onConfirm}
        accessibilityLabel="Confirm"
      >
        <Feather
          name="check"
          size={theme.iconSize.lg}
          color={theme.colors.content.inverse}
        />
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  button: {
    justifyContent: "center",
    alignItems: "center",
  },
  primaryButton: {
    elevation: 2,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
  },
});
