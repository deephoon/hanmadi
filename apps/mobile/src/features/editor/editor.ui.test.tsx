import { createTimeSignature } from "@hanmadi/domain";
import { act, renderHook } from "@testing-library/react-native";
import { describe, expect, it, jest } from "@jest/globals";
import React from "react";

import { AppContainerProvider } from "../../app/AppContainerProvider";
import { createAppContainer } from "../../app/createAppContainer";
import { useRhythmEditorViewModel } from "./useRhythmEditorViewModel";

describe("useRhythmEditorViewModel", () => {
  it("inserts at a tapped position, fills the measure, and saves explicitly", async () => {
    const onSaved = jest.fn();
    const container = createAppContainer({
      mode: "mock",
      createId: () => "card-1",
      now: () => "2026-08-07T00:00:00.000Z",
    });
    openDraft(container);

    const { result } = await renderHook(
      () => useRhythmEditorViewModel({ onSaved }),
      { wrapper: wrapperFor(container) },
    );

    await act(async () => result.current.selectEmptyTick(240));
    await act(async () => result.current.insertSelected("note", 240));

    expect(result.current.tokens).toEqual([
      expect.objectContaining({ startTick: 240, durationTicks: 240 }),
    ]);

    await act(async () => result.current.fillRemainingWithRest());
    expect(result.current.status).toBe("valid");

    await act(async () => result.current.save());
    await expect(container.cards.getById("card-1")).resolves.toBeTruthy();
    expect(onSaved).toHaveBeenCalledWith("card-1");
  });

  it("undoes and redoes a token insertion", async () => {
    const container = createAppContainer({ mode: "mock" });
    openDraft(container);

    const { result } = await renderHook(
      () => useRhythmEditorViewModel({ onSaved: jest.fn() }),
      { wrapper: wrapperFor(container) },
    );

    await act(async () => result.current.insertSelected("note", 120));
    expect(result.current.tokens).toHaveLength(1);
    await act(async () => result.current.undo());
    expect(result.current.tokens).toHaveLength(0);
    await act(async () => result.current.redo());
    expect(result.current.tokens).toHaveLength(1);
  });
});

function openDraft(container: ReturnType<typeof createAppContainer>) {
  const flow = container.practiceFlowStore.getState();
  flow.selectSource("file:///source.jpg");
  flow.completeCrop("file:///cropped.jpg");
  flow.completeSetup({
    title: "첫 마디",
    bpm: 80,
    timeSignature: createTimeSignature(4, 4),
    countMode: "number",
  });
  container.practiceSession.createDraft();
}

function wrapperFor(container: ReturnType<typeof createAppContainer>) {
  return function Wrapper({ children }: { children: React.ReactNode }) {
    return (
      <AppContainerProvider container={container}>
        {children}
      </AppContainerProvider>
    );
  };
}
