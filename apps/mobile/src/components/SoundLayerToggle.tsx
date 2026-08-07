import React from "react";
import { View, Text, Switch, StyleSheet } from "react-native";
import type { SoundLayerToggleProps } from "@hanmadi/design-tokens";
import { useTheme } from "../design-system/ThemeProvider";

export function SoundLayerToggle({
  testID,
  label,
  isEnabled,
  onToggle,
}: SoundLayerToggleProps) {
  const theme = useTheme();

  return (
    <View
      testID={testID}
      style={[
        styles.container,
        {
          padding: theme.spacing.md,
          backgroundColor: theme.colors.background.surface,
          borderRadius: theme.radius.md,
        },
      ]}
    >
      <Text
        style={{
          fontFamily: theme.typography.label.fontFamily,
          fontSize: theme.typography.label.fontSize,
          fontWeight: theme.typography.label.fontWeight,
          color: theme.colors.content.primary,
          flex: 1,
        }}
      >
        {label}
      </Text>
      <Switch
        value={isEnabled}
        onValueChange={onToggle}
        trackColor={{
          false: theme.colors.border.subtle,
          true: theme.colors.action.primary,
        }}
        thumbColor={theme.colors.content.inverse}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 8,
  },
});
