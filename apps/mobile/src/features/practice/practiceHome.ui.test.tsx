import { fireEvent, render, screen } from "@testing-library/react-native";
import { describe, expect, it, jest } from "@jest/globals";
import React from "react";

import { PracticeHomeScreen } from "./PracticeHomeScreen";
import { createPracticeHomePreviewViewModel } from "./viewModel";

describe("PracticeHomeScreen", () => {
  it("reaches settings, which is the only way to the sound library", async () => {
    const openSettings = jest.fn();

    await render(
      <PracticeHomeScreen
        viewModel={createPracticeHomePreviewViewModel({ openSettings })}
      />,
    );

    await fireEvent.press(screen.getByLabelText("설정"));
    expect(openSettings).toHaveBeenCalledTimes(1);
  });
});
