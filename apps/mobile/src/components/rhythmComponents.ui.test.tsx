import { fireEvent, render, screen } from "@testing-library/react-native";
import { describe, expect, it, jest } from "@jest/globals";

import { RhythmPalette } from "./RhythmPalette";
import { calculateDraggedStartTick, RhythmTimeline } from "./RhythmTimeline";

describe("rhythm input components", () => {
  it("emits domain tick durations from the palette", async () => {
    const onSelect = jest.fn();
    await render(<RhythmPalette onSelect={onSelect} />);

    await fireEvent.press(screen.getByRole("button", { name: "4분음표" }));

    expect(onSelect).toHaveBeenCalledWith("note", 240);
  });

  it("offers the triplet and dotted durations the chant words need", async () => {
    const onSelect = jest.fn();
    await render(<RhythmPalette onSelect={onSelect} />);

    await fireEvent.press(screen.getByRole("button", { name: "셋잇단음표" }));
    await fireEvent.press(screen.getByRole("button", { name: "점4분음표" }));

    expect(onSelect).toHaveBeenNthCalledWith(1, "note", 80);
    expect(onSelect).toHaveBeenNthCalledWith(2, "note", 360);
  });

  it("snaps a timeline press onto the shared note grid", async () => {
    const onSelectEmptyTick = jest.fn();
    await render(
      <RhythmTimeline
        testID="rhythm"
        capacityTicks={960}
        ticksPerBeat={240}
        tokens={[]}
        selectedTokenId={null}
        isReadOnly={false}
        onSelectToken={jest.fn()}
        onMoveToken={jest.fn()}
        onSelectEmptyTick={onSelectEmptyTick}
      />,
    );

    const grid = screen.getByTestId("rhythm-grid");
    await fireEvent(grid, "layout", {
      nativeEvent: { layout: { width: 320, height: 96, x: 0, y: 0 } },
    });
    await fireEvent.press(grid, { nativeEvent: { locationX: 160 } });

    expect(onSelectEmptyTick).toHaveBeenCalledWith(480);
  });

  it("moves a token by its snapped drag distance", async () => {
    const onMoveToken = jest.fn();
    await render(
      <RhythmTimeline
        testID="rhythm"
        capacityTicks={960}
        ticksPerBeat={240}
        tokens={[
          {
            id: "note-1",
            type: "note",
            startTick: 0,
            durationTicks: 240,
            label: "4분음표",
            isAccent: true,
          },
        ]}
        selectedTokenId={null}
        isReadOnly={false}
        onSelectToken={jest.fn()}
        onMoveToken={onMoveToken}
        onSelectEmptyTick={jest.fn()}
      />,
    );

    const grid = screen.getByTestId("rhythm-grid");
    await fireEvent(grid, "layout", {
      nativeEvent: { layout: { width: 320, height: 96, x: 0, y: 0 } },
    });
    const token = screen.getByTestId("rhythm-token-note-1");
    expect(typeof token.props.onResponderMove).toBe("function");
    expect(
      calculateDraggedStartTick({
        startTick: 0,
        durationTicks: 240,
        distanceX: 80,
        timelineWidth: 320,
        capacityTicks: 960,
        ticksPerBeat: 240,
      }),
    ).toBe(240);
  });
});
