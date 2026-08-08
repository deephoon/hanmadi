import React, { useMemo, useEffect, useRef } from "react";
import { View, Text, StyleSheet, Animated } from "react-native";
import type { TempoDisplayProps } from "@hanmadi/design-tokens";
import { useTheme } from "../design-system/ThemeProvider";

export function TempoDisplay({
  bpm,
  label,
  size,
  isChanging,
  activeBeatIndex,
  isPlaying,
  testID,
}: TempoDisplayProps) {
  const theme = useTheme();
  const scale = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    if (
      isPlaying &&
      activeBeatIndex !== null &&
      activeBeatIndex !== undefined
    ) {
      scale.setValue(1.15);
      Animated.timing(scale, {
        toValue: 1,
        duration: 200,
        useNativeDriver: true,
      }).start();
    }
  }, [activeBeatIndex, isPlaying, scale]);

  const styles = useMemo(
    () =>
      StyleSheet.create({
        container: {
          alignItems: "center",
          justifyContent: "center",
        },
        bpm: {
          ...theme.typography.displayTempo,
          color: isChanging
            ? theme.colors.content.secondary
            : theme.colors.content.primary,
          fontSize:
            size === "prominent"
              ? theme.typography.displayTempo.fontSize
              : theme.typography.headingLarge.fontSize,
        },
        label: {
          ...theme.typography.label,
          color: theme.colors.content.secondary,
          marginTop: theme.spacing.xs,
        },
      }),
    [theme, size, isChanging],
  );

  return (
    <View
      style={styles.container}
      testID={testID}
      accessibilityLabel={`${bpm} ${label}`}
    >
      <Animated.Text style={[styles.bpm, { transform: [{ scale }] }]}>
        {bpm}
      </Animated.Text>
      <Text style={styles.label}>{label}</Text>
    </View>
  );
}
