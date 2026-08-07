import React, { memo, useEffect, useMemo, useRef, useState } from "react";
import { View, Text, StyleSheet, Animated } from "react-native";
import type { TunerGaugeProps } from "@hanmadi/design-tokens";
import { useTheme } from "../design-system/ThemeProvider";

export const TunerGauge = memo(function TunerGauge({
  testID,
  cents,
  note,
}: TunerGaugeProps) {
  const theme = useTheme();
  const [animatedCents] = useState(() => new Animated.Value(cents));
  const hasMounted = useRef(false);

  useEffect(() => {
    if (!hasMounted.current) {
      hasMounted.current = true;
      return;
    }

    const animation = Animated.timing(animatedCents, {
      toValue: cents,
      duration: theme.motion.duration.fast,
      useNativeDriver: true,
    });
    animation.start();
    return () => animation.stop();
  }, [cents, theme, animatedCents]);

  const translateX = useMemo(
    () =>
      animatedCents.interpolate({
        inputRange: [-50, 50],
        outputRange: [-100, 100],
        extrapolate: "clamp",
      }),
    [animatedCents],
  );

  // Calculate indicator color based on cents value
  const isPerfect = Math.abs(cents) <= 5;
  const isGood = Math.abs(cents) <= 15;
  const indicatorColor = isPerfect
    ? theme.colors.status.success
    : isGood
      ? theme.colors.status.info
      : theme.colors.status.warning;

  return (
    <View
      testID={testID}
      style={[styles.container, { padding: theme.spacing.lg }]}
    >
      <Text
        style={{
          fontFamily: theme.typography.displayTempo.fontFamily,
          fontSize: theme.typography.displayTempo.fontSize,
          fontWeight: theme.typography.displayTempo.fontWeight,
          color: theme.colors.content.primary,
          marginBottom: theme.spacing.lg,
        }}
      >
        {note || "-"}
      </Text>

      <View
        style={[
          styles.gaugeTrack,
          {
            backgroundColor: theme.colors.background.surface,
            width: 220,
            borderRadius: theme.radius.full,
          },
        ]}
      >
        <View
          style={[
            styles.centerMark,
            { backgroundColor: theme.colors.border.strong },
          ]}
        />
        <Animated.View
          style={[
            styles.indicator,
            {
              backgroundColor: indicatorColor,
              transform: [{ translateX }],
              borderRadius: theme.radius.full,
            },
          ]}
        />
      </View>
    </View>
  );
});

const styles = StyleSheet.create({
  container: {
    alignItems: "center",
    justifyContent: "center",
  },
  gaugeTrack: {
    height: 8,
    position: "relative",
    justifyContent: "center",
    alignItems: "center",
  },
  centerMark: {
    position: "absolute",
    width: 2,
    height: 24,
  },
  indicator: {
    position: "absolute",
    width: 12,
    height: 24,
  },
});
