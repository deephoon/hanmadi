import React, { memo } from "react";
import { View, StyleSheet, ScrollView, TouchableOpacity } from "react-native";
import type {
  RhythmTimelineProps,
  RhythmTokenModel,
} from "@hanmadi/design-tokens";
import { useTheme } from "../design-system/ThemeProvider";
import { RhythmToken } from "./RhythmToken";

export const RhythmTimeline = memo(function RhythmTimeline({
  testID,
  capacityTicks,
  ticksPerBeat,
  tokens,
  selectedTokenId,
  isReadOnly,
  onSelectToken,
  // Drag-to-move is not implemented yet; see EDT-001 in docs/review/REVIEW_REPORT.md.
  onMoveToken: _onMoveToken,
  onSelectEmptyTick,
}: RhythmTimelineProps) {
  const theme = useTheme();
  const TICK_WIDTH = 30; // base width per tick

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
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{
          width: capacityTicks * TICK_WIDTH,
          minHeight: theme.touchTarget.comfortable * 1.5,
        }}
      >
        {Array.from({ length: capacityTicks }).map((_, i) => (
          <TouchableOpacity
            key={`tick-${i}`}
            style={[
              styles.tickBackground,
              {
                left: i * TICK_WIDTH,
                width: TICK_WIDTH,
                borderLeftColor:
                  i % ticksPerBeat === 0
                    ? theme.colors.border.strong
                    : theme.colors.border.subtle,
              },
            ]}
            disabled={isReadOnly}
            onPress={() => onSelectEmptyTick(i)}
          />
        ))}

        {tokens.map((token: RhythmTokenModel) => (
          <View
            key={token.id}
            style={[
              styles.tokenWrapper,
              {
                left: token.startTick * TICK_WIDTH,
                width: token.durationTicks * TICK_WIDTH,
                padding: theme.spacing.xs,
              },
            ]}
          >
            <RhythmToken
              token={token}
              isSelected={token.id === selectedTokenId}
              isDisabled={isReadOnly}
              onPress={onSelectToken}
              onLongPress={(id: string) => {
                if (!isReadOnly) {
                  onSelectToken(id);
                }
              }}
            />
          </View>
        ))}
      </ScrollView>
    </View>
  );
});

const styles = StyleSheet.create({
  container: {
    borderWidth: 1,
    overflow: "hidden",
    marginVertical: 8,
  },
  tickBackground: {
    position: "absolute",
    top: 0,
    bottom: 0,
    borderLeftWidth: 1,
  },
  tokenWrapper: {
    position: "absolute",
    top: 0,
    bottom: 0,
    justifyContent: "center",
  },
});
