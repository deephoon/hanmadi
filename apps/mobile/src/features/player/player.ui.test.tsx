import { createTimeSignature, type MeasureCard } from "@hanmadi/domain";
import { act, renderHook, waitFor } from "@testing-library/react-native";
import { describe, expect, it } from "@jest/globals";
import React from "react";

import { AppContainerProvider } from "../../app/AppContainerProvider";
import { createAppContainer } from "../../app/createAppContainer";
import { usePracticePlayerViewModel } from "./usePracticePlayerViewModel";

describe("usePracticePlayerViewModel", () => {
  it("loads a saved card and starts its meter without JS scheduling", async () => {
    const container = createAppContainer({ mode: "mock" });
    await container.cards.save(createCard());

    const { result } = await renderHook(
      () => usePracticePlayerViewModel({ cardId: "card-1" }),
      { wrapper: wrapperFor(container) },
    );

    await waitFor(() => expect(result.current.status).toBe("idle"));
    expect(result.current).toMatchObject({
      title: "첫 마디",
      meterLabel: "3/4",
      beatCount: 3,
      accentIndices: [0],
    });

    await act(async () => result.current.togglePlayback());
    expect(result.current.status).toBe("playing");
    if (container.audio.status !== "ready")
      throw new Error("audio unavailable");
    await expect(
      container.audio.adapters.metronome.getPlaybackState(),
    ).resolves.toMatchObject({ status: "playing", bpm: 80 });
  });
});

function createCard(): MeasureCard {
  return {
    id: "card-1",
    title: "첫 마디",
    croppedImageUri: "file:///card.jpg",
    bpm: 80,
    timeSignature: createTimeSignature(3, 4),
    countMode: "number",
    rhythmEvents: [
      {
        id: "note-1",
        type: "note",
        durationTicks: 720,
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
