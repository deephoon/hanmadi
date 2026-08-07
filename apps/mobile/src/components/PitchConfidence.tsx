import React, { memo, useEffect, useMemo, useRef, useState } from "react";
import { View, StyleSheet, Animated, Text } from "react-native";
import type { PitchConfidenceProps } from "@hanmadi/design-tokens";
import { useTheme } from "../design-system/ThemeProvider";

export const PitchConfidence = memo(function PitchConfidence({
  testID,
  confidence,
}: PitchConfidenceProps) {
  const theme = useTheme();
  const [animatedConf] = useState(() => new Animated.Value(confidence));
  const hasMounted = useRef(false);

  useEffect(() => {
    if (!hasMounted.current) {
      hasMounted.current = true;
      return;
    }

    const animation = Animated.timing(animatedConf, {
      toValue: Math.max(0, Math.min(1, confidence)), // clamp between 0 and 1
      duration: theme.motion.duration.fast,
      useNativeDriver: false,
    });
    animation.start();
    return () => animation.stop();
  }, [confidence, theme, animatedConf]);

  const widthInterp = useMemo(
    () =>
      animatedConf.interpolate({
        inputRange: [0, 1],
        outputRange: ["0%", "100%"],
      }),
    [animatedConf],
  );

  return (
    <View
      testID={testID}
      style={[styles.container, { padding: theme.spacing.sm }]}
    >
      <Text
        style={{
          fontFamily: theme.typography.caption.fontFamily,
          fontSize: theme.typography.caption.fontSize,
          color: theme.colors.content.secondary,
          marginBottom: theme.spacing.xs,
        }}
      >
        Confidence
      </Text>
      <View
        style={[
          styles.barBg,
          {
            backgroundColor: theme.colors.background.surface,
            borderRadius: theme.radius.sm,
            height: 6,
          },
        ]}
      >
        <Animated.View
          style={[
            styles.barFill,
            {
              backgroundColor:
                confidence > 0.7
                  ? theme.colors.status.success
                  : confidence > 0.4
                    ? theme.colors.status.info
                    : theme.colors.status.warning,
              borderRadius: theme.radius.sm,
              width: widthInterp,
              height: "100%",
            },
          ]}
        />
      </View>
    </View>
  );
});

const styles = StyleSheet.create({
  container: {
    width: "100%",
  },
  barBg: {
    width: "100%",
    overflow: "hidden",
  },
  barFill: {
    position: "absolute",
    left: 0,
    top: 0,
  },
});
