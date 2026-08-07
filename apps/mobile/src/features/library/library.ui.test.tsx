import { createTimeSignature, type MeasureCard } from "@hanmadi/domain";
import { act, renderHook, waitFor } from "@testing-library/react-native";
import { describe, expect, it, jest } from "@jest/globals";
import React from "react";

import { AppContainerProvider } from "../../app/AppContainerProvider";
import { createAppContainer } from "../../app/createAppContainer";
import { useMeasureLibraryViewModel } from "./useMeasureLibraryViewModel";

describe("useMeasureLibraryViewModel", () => {
  it("lists, opens, and deletes persisted cards", async () => {
    const onOpen = jest.fn();
    const container = createAppContainer({ mode: "mock" });
    await container.cards.save(createCard());

    const { result } = await renderHook(
      () => useMeasureLibraryViewModel({ onOpen }),
      { wrapper: wrapperFor(container) },
    );
    await waitFor(() => expect(result.current.status).toBe("ready"));

    expect(result.current.cards).toEqual([
      { id: "card-1", title: "첫 마디", bpm: 80, meterLabel: "4/4" },
    ]);

    await act(async () => result.current.openCard("card-1"));
    expect(container.editorStore.getState().draft?.id).toBe("card-1");
    expect(onOpen).toHaveBeenCalledWith("card-1");

    await act(async () => result.current.deleteCard("card-1"));
    await waitFor(() => expect(result.current.status).toBe("empty"));
    await expect(container.cards.getById("card-1")).resolves.toBeNull();
  });
});

function createCard(): MeasureCard {
  return {
    id: "card-1",
    title: "첫 마디",
    croppedImageUri: "file:///card.jpg",
    bpm: 80,
    timeSignature: createTimeSignature(4, 4),
    countMode: "number",
    rhythmEvents: [
      {
        id: "note-1",
        type: "note",
        durationTicks: 960,
        startTick: 0,
        accent: true,
        percussionSound: "stick",
      },
    ],
    instrumentMode: "melodic",
    practiceSettings: {
      countInBars: 1,
      repeatCount: 4,
      voiceCountEnabled: true,
      rhythmVoiceEnabled: false,
      clickEnabled: true,
      percussionEnabled: false,
      startBpm: 80,
      targetBpm: 80,
      bpmStep: 5,
    },
    createdAt: "2026-08-07T00:00:00.000Z",
    updatedAt: "2026-08-07T00:00:00.000Z",
  };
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
