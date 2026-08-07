import React, { memo, useEffect, useMemo, useRef, useState } from "react";
import { View, StyleSheet, Animated } from "react-native";
import type { MeasureProgressProps } from "@hanmadi/design-tokens";
import { useTheme } from "../design-system/ThemeProvider";

export const MeasureProgress = memo(function MeasureProgress({
  testID,
  progress,
}: MeasureProgressProps) {
  const theme = useTheme();
  const [animatedProgress] = useState(() => new Animated.Value(progress));
  const hasMounted = useRef(false);

  useEffect(() => {
    if (!hasMounted.current) {
      hasMounted.current = true;
      return;
    }

    const animation = Animated.timing(animatedProgress, {
      toValue: progress,
      duration: theme.motion.duration.fast,
      useNativeDriver: false, // width/flex animation requires false
    });
    animation.start();
    return () => animation.stop();
  }, [progress, theme, animatedProgress]);

  const widthInterpolation = useMemo(
    () =>
      animatedProgress.interpolate({
        inputRange: [0, 1],
        outputRange: ["0%", "100%"],
      }),
    [animatedProgress],
  );

  return (
    <View
      testID={testID}
      style={[
        styles.container,
        {
          backgroundColor: theme.colors.background.surface,
          borderRadius: theme.radius.full,
        },
      ]}
    >
      <Animated.View
        style={[
          styles.fill,
          {
            backgroundColor: theme.colors.action.primary,
            borderRadius: theme.radius.full,
            width: widthInterpolation,
          },
        ]}
      />
    </View>
  );
});

const styles = StyleSheet.create({
  container: {
    height: 8,
    width: "100%",
    overflow: "hidden",
  },
  fill: {
    height: "100%",
  },
});
