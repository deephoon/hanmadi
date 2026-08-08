import { fireEvent, render, screen } from "@testing-library/react-native";
import { describe, expect, it, jest } from "@jest/globals";
import React from "react";

import { ChantLibraryScreen } from "./ChantLibraryScreen";
import { createChantLibraryPreviewViewModel } from "./viewModel";

async function renderScreen(
  viewModel = createChantLibraryPreviewViewModel(),
): Promise<void> {
  await render(<ChantLibraryScreen viewModel={viewModel} />);
}

describe("ChantLibraryScreen", () => {
  it("says how much of the chant is still missing", async () => {
    await renderScreen(
      createChantLibraryPreviewViewModel({
        syllables: [
          { syllable: "콩", isRecorded: true, durationMs: 400 },
          { syllable: "사", isRecorded: false },
        ],
      }),
    );

    expect(screen.getByText(/2개 중 1개 녹음했습니다/)).toBeTruthy();
  });

  it("asks for a recording of the syllable that has none", async () => {
    const startRecording = jest.fn<(syllable: string) => void>();
    await renderScreen(
      createChantLibraryPreviewViewModel({
        syllables: [{ syllable: "토", isRecorded: false }],
        startRecording,
      }),
    );

    await fireEvent.press(screen.getByRole("button", { name: "녹음" }));

    expect(startRecording).toHaveBeenCalledWith("토");
  });

  it("offers a re-take and a listen once a syllable is recorded", async () => {
    const preview = jest.fn<(syllable: string) => void>();
    await renderScreen(
      createChantLibraryPreviewViewModel({
        syllables: [{ syllable: "토", isRecorded: true, durationMs: 400 }],
        preview,
      }),
    );

    expect(screen.getByRole("button", { name: "다시 녹음" })).toBeTruthy();
    await fireEvent.press(screen.getByRole("button", { name: "듣기" }));

    expect(preview).toHaveBeenCalledWith("토");
  });

  it("marks a recorded syllable for screen readers", async () => {
    await renderScreen(
      createChantLibraryPreviewViewModel({
        syllables: [
          { syllable: "콩", isRecorded: true, durationMs: 400 },
          { syllable: "사", isRecorded: false },
        ],
      }),
    );

    expect(screen.getByLabelText("콩, 녹음됨")).toBeTruthy();
    expect(screen.getByLabelText("사, 녹음 없음")).toBeTruthy();
  });

  it("shows the elapsed time only for the syllable being said", async () => {
    await renderScreen(
      createChantLibraryPreviewViewModel({
        status: "recording",
        recordingSyllable: "토",
        recordingSeconds: 3,
        syllables: [
          { syllable: "토", isRecorded: false },
          { syllable: "마", isRecorded: false },
        ],
      }),
    );

    expect(screen.getByText("녹음 중 3초")).toBeTruthy();
    expect(screen.getByRole("button", { name: "멈추기" })).toBeTruthy();
  });
});
