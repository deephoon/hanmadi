import { fireEvent, render, screen } from "@testing-library/react-native";
import { describe, expect, it, jest } from "@jest/globals";

import { ScoreCaptureScreen } from "./capture/ScoreCaptureScreen";
import { RhythmEditorScreen } from "./editor/RhythmEditorScreen";
import { PracticePlayerScreen } from "./player/PracticePlayerScreen";
import { TunerScreen } from "./tuner/TunerScreen";

describe("screen state contracts", () => {
  it("shows camera permission recovery when access is blocked", async () => {
    const openSettings = jest.fn();

    await render(
      <ScoreCaptureScreen
        viewModel={{
          status: "permission-blocked",
          message: "사진 촬영 권한이 필요합니다.",
          capture: jest.fn(),
          chooseFromLibrary: jest.fn(),
          openSettings,
          cancel: jest.fn(),
        }}
      />,
    );

    await fireEvent.press(screen.getByText("설정 열기"));
    expect(openSettings).toHaveBeenCalledTimes(1);
  });

  it("offers rest filling for an incomplete measure", async () => {
    const fillRemainingWithRest = jest.fn();

    await render(
      <RhythmEditorScreen
        viewModel={{
          croppedImageUri: "file:///measure.png",
          meterLabel: "4/4",
          capacityTicks: 960,
          remainingTicks: 240,
          status: "incomplete",
          statusMessage: "한 박이 비어 있습니다.",
          tokens: [],
          fillRemainingWithRest,
          addQuarterNote: jest.fn(),
          preview: jest.fn(),
        }}
      />,
    );

    await fireEvent.press(
      screen.getByRole("button", { name: /쉼표로 채우기/ }),
    );
    expect(fillRemainingWithRest).toHaveBeenCalledTimes(1);
  });

  it("shows audio retry without claiming playback is active", async () => {
    const retry = jest.fn();

    await render(
      <PracticePlayerScreen
        viewModel={{
          title: "첫 마디",
          bpm: 80,
          status: "error",
          isPlaying: false,
          currentBeatIndex: null,
          message: "소리를 시작하지 못했습니다.",
          togglePlayback: jest.fn(),
          retry,
        }}
      />,
    );

    expect(screen.queryByText("일시정지")).toBeNull();
    await fireEvent.press(screen.getByText("다시 시도"));
    expect(retry).toHaveBeenCalledTimes(1);
  });

  it("shows a no-input tuner state", async () => {
    await render(
      <TunerScreen
        viewModel={{
          status: "listening-no-input",
          noteName: null,
          frequencyHz: null,
          cents: null,
          message: "악기 소리를 내주세요.",
          start: jest.fn(),
          stop: jest.fn(),
        }}
      />,
    );

    expect(screen.getByText("악기 소리를 내주세요.")).toBeTruthy();
    expect(screen.queryByText(/Hz/)).toBeNull();
  });
});
