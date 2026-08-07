import React, { memo, useEffect, useState } from "react";
import { View, StyleSheet, Animated } from "react-native";
import type { BeatIndicatorProps } from "@hanmadi/design-tokens";
import { useTheme } from "../design-system/ThemeProvider";

export const BeatIndicator = memo(function BeatIndicator({
  testID,
  beatCount,
  activeBeatIndex,
  accentIndices,
  isPlaying,
  accessibilityLabel,
}: BeatIndicatorProps) {
  const theme = useTheme();

  return (
    <View
      style={[styles.container, { padding: theme.spacing.md }]}
      testID={testID}
      accessibilityLabel={accessibilityLabel}
    >
      {Array.from({ length: beatCount }).map((_, index) => {
        const isActive = index === activeBeatIndex;
        const isAccent = accentIndices.includes(index);

        return (
          <BeatDot
            key={index}
            isActive={isActive}
            isAccent={isAccent}
            isPlaying={isPlaying}
          />
        );
      })}
    </View>
  );
});

const BeatDot = memo(function BeatDot({
  isActive,
  isAccent,
  isPlaying,
}: {
  isActive: boolean;
  isAccent: boolean;
  isPlaying: boolean;
}) {
  const theme = useTheme();
  const [scale] = useState(() => new Animated.Value(1));
  const [opacity] = useState(() => new Animated.Value(0.3));

  useEffect(() => {
    if (isActive && isPlaying) {
      Animated.sequence([
        Animated.timing(scale, {
          toValue: 1.2,
          duration: theme.motion.duration.fast,
          useNativeDriver: true,
        }),
        Animated.timing(scale, {
          toValue: 1,
          duration: theme.motion.duration.normal,
          useNativeDriver: true,
        }),
      ]).start();

      Animated.sequence([
        Animated.timing(opacity, {
          toValue: 1,
          duration: theme.motion.duration.instant,
          useNativeDriver: true,
        }),
        Animated.timing(opacity, {
          toValue: 0.7,
          duration: theme.motion.duration.normal,
          useNativeDriver: true,
        }),
      ]).start();
    } else {
      Animated.timing(opacity, {
        toValue: 0.3,
        duration: theme.motion.duration.normal,
        useNativeDriver: true,
      }).start();
      Animated.timing(scale, {
        toValue: 1,
        duration: theme.motion.duration.normal,
        useNativeDriver: true,
      }).start();
    }
  }, [isActive, isPlaying, theme, scale, opacity]);

  return (
    <Animated.View
      style={[
        {
          width: 16,
          height: 16,
          borderRadius: 8,
          backgroundColor: isAccent
            ? theme.colors.accentBeat
            : theme.colors.content.primary,
          marginHorizontal: theme.spacing.sm,
          transform: [{ scale }],
          opacity,
        },
      ]}
    />
  );
});

const styles = StyleSheet.create({
  container: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
  },
});
