import {
  act,
  fireEvent,
  render,
  renderHook,
  screen,
  waitFor,
} from "@testing-library/react-native";
import { describe, expect, it, jest } from "@jest/globals";
import React from "react";

import { AppContainerProvider } from "../../app/AppContainerProvider";
import { createAppContainer } from "../../app/createAppContainer";
import { RecordingError } from "../../application/sounds/AudioRecordingGateway";
import { BUILTIN_CLICK_SOUND_ID } from "../../application/sounds/ClickSound";
import { InMemoryClickSoundRepository } from "../../application/sounds/ClickSoundRepository";
import { SoundLibraryScreen } from "./SoundLibraryScreen";
import { useSoundLibraryViewModel } from "./useSoundLibraryViewModel";
import { createSoundLibraryPreviewViewModel } from "./viewModel";

async function renderScreen(viewModel = createSoundLibraryPreviewViewModel()) {
  await render(<SoundLibraryScreen viewModel={viewModel} />);
}

describe("SoundLibraryScreen", () => {
  it("offers recording as the single primary action", async () => {
    await renderScreen();

    expect(screen.getByText("새 소리 녹음하기")).toBeTruthy();
  });

  it("tells the user how to add a sound when none are recorded", async () => {
    await renderScreen();

    expect(screen.getByText("녹음한 소리가 없습니다")).toBeTruthy();
  });

  it("marks the sound in use for screen readers", async () => {
    await renderScreen();

    expect(screen.getByLabelText("기본 클릭, 사용 중")).toBeTruthy();
  });

  it("switches the action while recording and offers a way out", async () => {
    await renderScreen(
      createSoundLibraryPreviewViewModel({ status: "recording" }),
    );

    expect(screen.getByText("녹음 멈추기")).toBeTruthy();
    expect(screen.getByText("취소")).toBeTruthy();
  });

  it("shows how long the recording has been running", async () => {
    await renderScreen(
      createSoundLibraryPreviewViewModel({
        status: "recording",
        recordingSeconds: 3,
      }),
    );

    expect(screen.getByText("녹음 중 3초")).toBeTruthy();
  });

  it("lets a recorded sound be heard before it is chosen", async () => {
    const preview = jest.fn<(soundId: string) => void>();

    await renderScreen(
      createSoundLibraryPreviewViewModel({
        preview,
        sounds: [
          {
            id: "sound-1",
            name: "내 소리",
            kind: "recorded",
            isSelected: false,
          },
        ],
      }),
    );

    await fireEvent.press(screen.getByText("듣기"));
    expect(preview).toHaveBeenCalledWith("sound-1");
  });

  it("shows a failure without losing the list", async () => {
    await renderScreen(
      createSoundLibraryPreviewViewModel({
        status: "error",
        message: "마이크 권한이 필요합니다.",
      }),
    );

    expect(screen.getByText("마이크 권한이 필요합니다.")).toBeTruthy();
    expect(screen.getByText("기본 클릭")).toBeTruthy();
  });
});

describe("useSoundLibraryViewModel", () => {
  function wrapper(container: ReturnType<typeof createAppContainer>) {
    return function Wrapper({ children }: { children: React.ReactNode }) {
      return (
        <AppContainerProvider container={container}>
          {children}
        </AppContainerProvider>
      );
    };
  }

  it("starts on the built-in click", async () => {
    const container = createAppContainer({ mode: "mock" });

    const { result } = await renderHook(() => useSoundLibraryViewModel(), {
      wrapper: wrapper(container),
    });

    await waitFor(() => expect(result.current.status).toBe("ready"));
    expect(result.current.sounds).toHaveLength(1);
    expect(result.current.sounds[0]?.id).toBe(BUILTIN_CLICK_SOUND_ID);
    expect(result.current.sounds[0]?.isSelected).toBe(true);
  });

  it("reports why recording failed instead of staying silent", async () => {
    const container = createAppContainer({
      mode: "mock",
      clickSounds: new InMemoryClickSoundRepository(),
      recorder: {
        start: async () => {
          throw new RecordingError("failed", "마이크를 열지 못했습니다.");
        },
        stop: async () => {
          throw new RecordingError("failed", "마이크를 열지 못했습니다.");
        },
        cancel: async () => {},
      },
    });

    const { result } = await renderHook(() => useSoundLibraryViewModel(), {
      wrapper: wrapper(container),
    });
    await waitFor(() => expect(result.current.status).toBe("ready"));

    await act(async () => {
      await result.current.startRecording();
    });

    expect(result.current.status).toBe("ready");
    expect(result.current.message).toBe("마이크를 열지 못했습니다.");
  });
});
