import React, { useMemo } from "react";
import { View, Text, TouchableOpacity, StyleSheet } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import type { TopAppBarProps } from "@hanmadi/design-tokens";
import { useTheme } from "../design-system/ThemeProvider";

export function TopAppBar({
  title,
  onBack,
  rightAction,
  testID,
}: TopAppBarProps) {
  const theme = useTheme();

  const styles = useMemo(
    () =>
      StyleSheet.create({
        safeArea: {
          backgroundColor: theme.colors.background.surface,
        },
        container: {
          flexDirection: "row",
          alignItems: "center",
          justifyContent: "space-between",
          backgroundColor: theme.colors.background.surface,
          paddingHorizontal: theme.spacing.md,
          paddingVertical: theme.spacing.sm,
          minHeight: 56,
          borderBottomWidth: 1,
          borderBottomColor: theme.colors.border.subtle,
          shadowColor: "#000",
          shadowOffset: { width: 0, height: 2 },
          shadowOpacity: 0.03,
          shadowRadius: 4,
          elevation: 3,
        },
        left: {
          flex: 1,
          alignItems: "flex-start",
        },
        center: {
          flex: 2,
          alignItems: "center",
        },
        right: {
          flex: 1,
          alignItems: "flex-end",
        },
        title: {
          ...theme.typography.title,
          color: theme.colors.content.primary,
        },
        backButton: {
          padding: theme.spacing.xs,
          minHeight: theme.touchTarget.minimum,
          minWidth: theme.touchTarget.minimum,
          alignItems: "center",
          justifyContent: "center",
        },
      }),
    [theme],
  );

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.container} testID={testID}>
        <View style={styles.left}>
          {onBack && (
            <TouchableOpacity
              style={styles.backButton}
              onPress={onBack}
              accessibilityRole="button"
              accessibilityLabel="Back"
            >
              <Feather
                name="arrow-left"
                size={theme.iconSize.md}
                color={theme.colors.content.primary}
              />
            </TouchableOpacity>
          )}
        </View>
        <View style={styles.center}>
          {title && (
            <Text style={styles.title} numberOfLines={1}>
              {title}
            </Text>
          )}
        </View>
        <View style={styles.right}>{rightAction}</View>
      </View>
    </SafeAreaView>
  );
}
