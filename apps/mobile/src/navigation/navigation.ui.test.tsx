import { act, fireEvent, render, screen } from "@testing-library/react-native";
import { createTimeSignature } from "@hanmadi/domain";
import {
  NavigationContainer,
  createNavigationContainerRef,
} from "@react-navigation/native";
import { Alert } from "react-native";
import { describe, expect, it, jest } from "@jest/globals";

import { AppContainerProvider } from "../app/AppContainerProvider";
import { createAppContainer } from "../app/createAppContainer";
import { PracticeNavigator, RootNavigator } from "./RootNavigator";
import { PRACTICE_ROUTE_NAMES, type PracticeStackParamList } from "./types";

// These tests assert route registration and tab selection, not screen copy.
// Copy is Antigravity-owned and is not listed among the immutable contracts in
// docs/design/UI_CONTRACTS.md, so anchoring on it makes the suite fail on every
// wording change. See TST-001 in docs/review/REVIEW_REPORT.md.

describe("RootNavigator", () => {
  it("switches among the three root tools", async () => {
    await render(
      <AppContainerProvider container={createAppContainer({ mode: "mock" })}>
        <RootNavigator />
      </AppContainerProvider>,
    );

    expect(
      screen.getByRole("tab", { name: "연습", selected: true }),
    ).toBeTruthy();

    await fireEvent.press(screen.getByRole("tab", { name: "메트로놈" }));
    expect(
      screen.getByRole("tab", { name: "메트로놈", selected: true }),
    ).toBeTruthy();

    await fireEvent.press(screen.getByRole("tab", { name: "튜너" }));
    expect(
      screen.getByRole("tab", { name: "튜너", selected: true }),
    ).toBeTruthy();
  });
});

describe("PracticeNavigator", () => {
  it.each(PRACTICE_ROUTE_NAMES)(
    "registers and renders the %s screen",
    async (routeName) => {
      const navigationRef =
        createNavigationContainerRef<PracticeStackParamList>();

      await render(
        <AppContainerProvider container={createAppContainer({ mode: "mock" })}>
          <NavigationContainer ref={navigationRef}>
            <PracticeNavigator initialRouteName={routeName} />
          </NavigationContainer>
        </AppContainerProvider>,
      );

      expect(navigationRef.getCurrentRoute()?.name).toBe(routeName);
    },
  );

  it("carries setup choices into the real editor draft", async () => {
    const container = createAppContainer({
      mode: "mock",
      createId: () => "card-3-4",
    });
    const flow = container.practiceFlowStore.getState();
    flow.selectSource("file:///source.jpg");
    flow.completeCrop("file:///cropped.jpg");

    await render(
      <AppContainerProvider container={container}>
        <NavigationContainer>
          <PracticeNavigator initialRouteName="MeasureSetup" />
        </NavigationContainer>
      </AppContainerProvider>,
    );

    await fireEvent.press(screen.getByText("3/4"));
    await fireEvent.press(screen.getByText("리듬 만들기"));

    expect(container.editorStore.getState().draft?.timeSignature).toMatchObject(
      {
        numerator: 3,
        denominator: 4,
      },
    );
  });

  it("renders persisted cards on the actual practice home", async () => {
    const container = createAppContainer({
      mode: "mock",
      createId: () => "home-card",
    });
    const flow = container.practiceFlowStore.getState();
    flow.selectSource("file:///source.jpg");
    flow.completeCrop("file:///cropped.jpg");
    flow.completeSetup({
      title: "실제 저장 카드",
      bpm: 88,
      timeSignature: createTimeSignature(4, 4),
      countMode: "number",
    });
    container.practiceSession.createDraft();
    container.practiceSession.insertAt(0, "note", 960);
    await container.practiceSession.save();

    await render(
      <AppContainerProvider container={container}>
        <NavigationContainer>
          <PracticeNavigator />
        </NavigationContainer>
      </AppContainerProvider>,
    );

    expect(
      await screen.findByText("실제 저장 카드 · 88 BPM · 4/4"),
    ).toBeTruthy();
  });

  it("blocks navigation until a dirty editor draft is explicitly discarded", async () => {
    const container = createAppContainer({
      mode: "mock",
      createId: () => "dirty-card",
    });
    const flow = container.practiceFlowStore.getState();
    flow.selectSource("file:///source.jpg");
    flow.completeCrop("file:///cropped.jpg");
    flow.completeSetup({
      title: "저장 전 마디",
      bpm: 80,
      timeSignature: createTimeSignature(4, 4),
      countMode: "number",
    });
    container.practiceSession.createDraft();
    const navigationRef =
      createNavigationContainerRef<PracticeStackParamList>();
    const alert = jest
      .spyOn(Alert, "alert")
      .mockImplementation(() => undefined);

    await render(
      <AppContainerProvider container={container}>
        <NavigationContainer
          ref={navigationRef}
          initialState={{
            index: 1,
            routes: [
              {
                name: "MeasureSetup",
                params: { croppedImageUri: "file:///cropped.jpg" },
              },
              { name: "RhythmEditor", params: { draftId: "dirty-card" } },
            ],
          }}
        >
          <PracticeNavigator />
        </NavigationContainer>
      </AppContainerProvider>,
    );

    await act(async () => navigationRef.goBack());
    expect(navigationRef.getCurrentRoute()?.name).toBe("RhythmEditor");
    expect(alert).toHaveBeenCalledWith(
      "편집 내용을 버릴까요?",
      expect.any(String),
      expect.any(Array),
    );

    const buttons = alert.mock.calls[0]?.[2];
    await act(async () => buttons?.[1]?.onPress?.());

    expect(navigationRef.getCurrentRoute()?.name).toBe("MeasureSetup");
    expect(container.editorStore.getState().draft).toBeNull();
    alert.mockRestore();
  });
});
