import React, { useEffect, useRef, useState } from "react";
import { PanResponder, StyleSheet, Text, View } from "react-native";

import { useTheme } from "../design-system/ThemeProvider";

export type TrimSliderProps = {
  readonly durationMs: number;
  readonly trimStartMs: number;
  readonly onChange: (newStart: number) => void;
};

/**
 * Drag handle for the point a recorded click starts at, so the user can cut the
 * silence before their tap without re-recording.
 */
export function TrimSlider({
  durationMs,
  trimStartMs,
  onChange,
}: TrimSliderProps) {
  const theme = useTheme();
  const [width, setWidth] = useState(0);
  const [internalValue, setInternalValue] = useState(trimStartMs);

  // The PanResponder is created once, so its handlers would capture the first
  // render's values. Refs keep them reading what is on screen now.
  const widthRef = useRef(width);
  const durationRef = useRef(durationMs);
  const valueRef = useRef(internalValue);
  const onChangeRef = useRef(onChange);

  widthRef.current = width;
  durationRef.current = durationMs;
  onChangeRef.current = onChange;

  useEffect(() => {
    setInternalValue(trimStartMs);
    valueRef.current = trimStartMs;
  }, [trimStartMs]);

  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: () => true,
      onPanResponderGrant: (event) => {
        seek(event.nativeEvent.locationX);
      },
      onPanResponderMove: (event) => {
        seek(event.nativeEvent.locationX);
      },
      onPanResponderRelease: () => {
        onChangeRef.current(valueRef.current);
      },
    }),
  ).current;

  function seek(x: number): void {
    const trackWidth = widthRef.current;
    if (trackWidth <= 0) return;

    const ratio = Math.max(0, Math.min(1, x / trackWidth));
    const next = ratio * durationRef.current;
    valueRef.current = next;
    setInternalValue(next);
  }

  const ratio = durationMs > 0 ? Math.min(1, internalValue / durationMs) : 0;
  const offset = ratio * width;

  return (
    <View style={styles.container}>
      <View style={styles.readout}>
        <Text
          style={[
            theme.typography.label,
            { color: theme.colors.content.secondary },
          ]}
        >
          시작점 조절: {Math.round(internalValue)}ms
        </Text>
        <Text
          style={[
            theme.typography.label,
            { color: theme.colors.content.secondary },
          ]}
        >
          전체: {Math.round(durationMs)}ms
        </Text>
      </View>
      <View
        style={[styles.track, { backgroundColor: theme.colors.border.subtle }]}
        onLayout={(event) => setWidth(event.nativeEvent.layout.width)}
        {...panResponder.panHandlers}
      >
        <View
          style={[
            styles.fill,
            { backgroundColor: theme.colors.action.primary, width: offset },
          ]}
        />
        <View
          style={[
            styles.thumb,
            {
              left: offset,
              backgroundColor: theme.colors.action.primary,
              borderColor: theme.colors.background.surface,
            },
          ]}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    paddingVertical: 12,
  },
  readout: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 4,
  },
  track: {
    height: 32,
    borderRadius: 16,
    justifyContent: "center",
  },
  fill: {
    height: "100%",
    borderRadius: 16,
    position: "absolute",
    left: 0,
    opacity: 0.3,
  },
  thumb: {
    width: 24,
    height: 24,
    borderRadius: 12,
    position: "absolute",
    marginLeft: -12,
    borderWidth: 2,
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 2,
    elevation: 3,
  },
});
