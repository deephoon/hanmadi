import React, { memo, useMemo, useState } from "react";
import {
  PanResponder,
  Pressable,
  View,
  StyleSheet,
  type GestureResponderEvent,
  type LayoutChangeEvent,
} from "react-native";
import type {
  RhythmTimelineProps,
  RhythmTokenModel,
} from "@hanmadi/design-tokens";

import { useTheme } from "../design-system/ThemeProvider";
import { RhythmToken } from "./RhythmToken";

/**
 * A sixteenth is 60 ticks and a triplet eighth is 80, so the grid steps by
 * their common divisor to let both land where they are written.
 */
const SNAP_TICKS = 20;

export const RhythmTimeline = memo(function RhythmTimeline({
  testID,
  capacityTicks,
  ticksPerBeat,
  tokens,
  selectedTokenId,
  isReadOnly,
  onSelectToken,
  onMoveToken,
  onSelectEmptyTick,
}: RhythmTimelineProps) {
  const theme = useTheme();
  const [timelineWidth, setTimelineWidth] = useState(0);
  const beatCount = Math.ceil(capacityTicks / ticksPerBeat);

  function handleLayout(event: LayoutChangeEvent): void {
    setTimelineWidth(event.nativeEvent.layout.width);
  }

  function handlePress(event: GestureResponderEvent): void {
    if (isReadOnly || timelineWidth <= 0) return;
    const rawTick =
      (event.nativeEvent.locationX / timelineWidth) * capacityTicks;
    const step = Math.min(SNAP_TICKS, ticksPerBeat);
    const snappedTick = Math.min(
      capacityTicks - step,
      Math.max(0, Math.round(rawTick / step) * step),
    );
    onSelectEmptyTick(snappedTick);
  }

  return (
    <View
      testID={testID}
      style={[
        styles.container,
        {
          backgroundColor: theme.colors.background.surface,
          borderColor: theme.colors.border.subtle,
          borderRadius: theme.radius.md,
        },
      ]}
    >
      <Pressable
        testID={testID ? `${testID}-grid` : undefined}
        style={[
          styles.grid,
          { minHeight: theme.touchTarget.comfortable * 1.5 },
        ]}
        disabled={isReadOnly}
        onLayout={handleLayout}
        onPress={handlePress}
        accessibilityRole="button"
        accessibilityLabel="리듬 타임라인"
        accessibilityHint="빈 위치를 탭한 뒤 음표나 쉼표를 선택하세요"
      >
        {Array.from({ length: beatCount + 1 }).map((_, beatIndex) => (
          <View
            key={`beat-${beatIndex}`}
            pointerEvents="none"
            style={[
              styles.beatLine,
              {
                left: `${Math.min(100, (beatIndex / beatCount) * 100)}%`,
                backgroundColor: theme.colors.border.strong,
              },
            ]}
          />
        ))}

        {tokens.map((token: RhythmTokenModel) => (
          <DraggableRhythmToken
            key={token.id}
            {...(testID ? { testID: `${testID}-token-${token.id}` } : {})}
            token={token}
            capacityTicks={capacityTicks}
            ticksPerBeat={ticksPerBeat}
            timelineWidth={timelineWidth}
            isSelected={token.id === selectedTokenId}
            isReadOnly={isReadOnly}
            onSelect={onSelectToken}
            onMove={onMoveToken}
          />
        ))}
      </Pressable>
    </View>
  );
});

type DraggableRhythmTokenProps = {
  readonly testID?: string;
  readonly token: RhythmTokenModel;
  readonly capacityTicks: number;
  readonly ticksPerBeat: number;
  readonly timelineWidth: number;
  readonly isSelected: boolean;
  readonly isReadOnly: boolean;
  readonly onSelect: (id: string) => void;
  readonly onMove: (id: string, startTick: number) => void;
};

export function calculateDraggedStartTick({
  startTick,
  durationTicks,
  distanceX,
  timelineWidth,
  capacityTicks,
  ticksPerBeat,
}: {
  readonly startTick: number;
  readonly durationTicks: number;
  readonly distanceX: number;
  readonly timelineWidth: number;
  readonly capacityTicks: number;
  readonly ticksPerBeat: number;
}): number {
  if (timelineWidth <= 0) return startTick;
  const step = Math.min(SNAP_TICKS, ticksPerBeat);
  const deltaTicks = (distanceX / timelineWidth) * capacityTicks;
  const snappedTick = Math.round((startTick + deltaTicks) / step) * step;
  return Math.min(capacityTicks - durationTicks, Math.max(0, snappedTick));
}

function DraggableRhythmToken({
  testID,
  token,
  capacityTicks,
  ticksPerBeat,
  timelineWidth,
  isSelected,
  isReadOnly,
  onSelect,
  onMove,
}: DraggableRhythmTokenProps) {
  const theme = useTheme();
  const responder = useMemo(
    () =>
      PanResponder.create({
        onStartShouldSetPanResponder: () => false,
        onMoveShouldSetPanResponder: (_event, gesture) =>
          !isReadOnly && Math.abs(gesture.dx) >= 4,
        onPanResponderGrant: () => onSelect(token.id),
        onPanResponderRelease: (_event, gesture) => {
          if (isReadOnly || timelineWidth <= 0) return;
          const nextStartTick = calculateDraggedStartTick({
            startTick: token.startTick,
            durationTicks: token.durationTicks,
            distanceX: gesture.dx,
            timelineWidth,
            capacityTicks,
            ticksPerBeat,
          });
          if (nextStartTick !== token.startTick) {
            onMove(token.id, nextStartTick);
          }
        },
        onPanResponderTerminationRequest: () => false,
      }),
    [
      capacityTicks,
      isReadOnly,
      onMove,
      onSelect,
      ticksPerBeat,
      timelineWidth,
      token,
    ],
  );

  return (
    <View
      testID={testID}
      {...responder.panHandlers}
      style={[
        styles.tokenWrapper,
        {
          left: `${(token.startTick / capacityTicks) * 100}%`,
          width: `${(token.durationTicks / capacityTicks) * 100}%`,
          padding: theme.spacing.xs,
        },
      ]}
    >
      <RhythmToken
        token={token}
        isSelected={isSelected}
        isDisabled={isReadOnly}
        onPress={onSelect}
        onLongPress={(id: string) => {
          if (!isReadOnly) onSelect(id);
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    borderWidth: 1,
    overflow: "hidden",
    marginVertical: 8,
  },
  grid: {
    position: "relative",
    width: "100%",
  },
  beatLine: {
    position: "absolute",
    top: 0,
    bottom: 0,
    width: 1,
  },
  tokenWrapper: {
    position: "absolute",
    top: 0,
    bottom: 0,
    justifyContent: "center",
  },
});
