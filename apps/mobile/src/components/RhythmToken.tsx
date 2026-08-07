import React, { memo } from "react";
import { TouchableOpacity, Text, StyleSheet, View } from "react-native";
import type { RhythmTokenProps } from "@hanmadi/design-tokens";
import { useTheme } from "../design-system/ThemeProvider";
import { Feather } from "@expo/vector-icons";

export const RhythmToken = memo(function RhythmToken({
  testID,
  token,
  isSelected,
  isDisabled,
  onPress,
  onLongPress,
}: RhythmTokenProps) {
  const theme = useTheme();

  const backgroundColor = isSelected
    ? theme.colors.action.primary
    : theme.colors.background.surface;

  const borderColor = isSelected
    ? theme.colors.border.focus
    : theme.colors.border.subtle;

  const textColor = isSelected
    ? theme.colors.content.inverse
    : token.type === "rest"
      ? theme.colors.content.secondary
      : theme.colors.content.primary;

  return (
    <TouchableOpacity
      testID={testID}
      disabled={isDisabled}
      onPress={() => onPress(token.id)}
      onLongPress={() => onLongPress(token.id)}
      style={[
        styles.container,
        {
          backgroundColor,
          borderColor,
          borderRadius: theme.radius.sm,
          padding: theme.spacing.sm,
          minWidth: theme.touchTarget.minimum,
          minHeight: theme.touchTarget.minimum,
          opacity: isDisabled ? 0.5 : 1,
        },
      ]}
    >
      {token.type === "rest" ? (
        <Feather name="pause" size={theme.iconSize.sm} color={textColor} />
      ) : (
        <Text
          style={{
            fontFamily: theme.typography.label.fontFamily,
            fontSize: theme.typography.label.fontSize,
            fontWeight: theme.typography.label.fontWeight,
            color: textColor,
          }}
        >
          {token.label}
        </Text>
      )}
      {token.isAccent && (
        <View
          style={[
            styles.accentDot,
            {
              backgroundColor: theme.colors.accentBeat,
              marginTop: theme.spacing.xs,
            },
          ]}
        />
      )}
    </TouchableOpacity>
  );
});

const styles = StyleSheet.create({
  container: {
    alignItems: "center",
    justifyContent: "center",
    borderWidth: 1,
    marginHorizontal: 2,
  },
  accentDot: {
    width: 4,
    height: 4,
    borderRadius: 2,
  },
});
