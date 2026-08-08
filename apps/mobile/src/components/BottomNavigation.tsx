import React, { useMemo } from "react";
import { View, Text, TouchableOpacity, StyleSheet } from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { Feather } from "@expo/vector-icons";
import { toFeatherIconName } from "./featherIcon";
import type { BottomNavigationProps } from "@hanmadi/design-tokens";
import { useTheme } from "../design-system/ThemeProvider";

export function BottomNavigation({
  items,
  selectedKey,
  onSelect,
  testID,
}: BottomNavigationProps) {
  const theme = useTheme();

  const styles = useMemo(
    () =>
      StyleSheet.create({
        safeArea: {
          backgroundColor: theme.colors.background.surface,
        },
        container: {
          flexDirection: "row",
          backgroundColor: theme.colors.background.surface,
          borderTopWidth: 1,
          borderTopColor: theme.colors.border.subtle,
          paddingTop: theme.spacing.xs,
          paddingBottom: theme.spacing.sm,
          shadowColor: "#000",
          shadowOffset: { width: 0, height: -2 },
          shadowOpacity: 0.03,
          shadowRadius: 4,
          elevation: 8,
        },
        item: {
          flex: 1,
          alignItems: "center",
          justifyContent: "center",
          paddingVertical: theme.spacing.sm,
          minHeight: theme.touchTarget.minimum,
        },
        label: {
          ...theme.typography.label,
          marginTop: theme.spacing.xs,
        },
      }),
    [theme],
  );

  return (
    <SafeAreaView style={styles.safeArea} edges={["bottom"]}>
      <View style={styles.container} testID={testID}>
        {items.map((item) => {
          const isSelected = item.key === selectedKey;
          const color = isSelected
            ? theme.colors.action.primary
            : theme.colors.content.secondary;

          return (
            <TouchableOpacity
              key={item.key}
              style={styles.item}
              onPress={() => onSelect(item.key)}
              accessibilityRole="tab"
              accessibilityState={{ selected: isSelected }}
              accessibilityLabel={item.accessibilityLabel || item.label}
            >
              <Feather
                name={toFeatherIconName(item.iconName)}
                size={theme.iconSize.md}
                color={color}
              />
              <Text style={[styles.label, { color }]}>{item.label}</Text>
            </TouchableOpacity>
          );
        })}
      </View>
    </SafeAreaView>
  );
}
