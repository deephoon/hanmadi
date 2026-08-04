import { fireEvent, render, screen } from "@testing-library/react-native";
import { NavigationContainer } from "@react-navigation/native";
import { describe, expect, it } from "@jest/globals";

import { PracticeNavigator, RootNavigator } from "./RootNavigator";
import { PRACTICE_ROUTE_NAMES, type PracticeRouteName } from "./types";

describe("RootNavigator", () => {
  it("switches among the three root tools", async () => {
    await render(<RootNavigator />);

    expect(screen.getByText("오늘 어떤 부분을 연습할까요?")).toBeTruthy();

    await fireEvent.press(screen.getByText("메트로놈"));
    expect(screen.getByText("빠르기와 박자를 맞춰보세요.")).toBeTruthy();

    await fireEvent.press(screen.getByText("튜너"));
    expect(screen.getByText("악기 소리를 내주세요.")).toBeTruthy();
  });
});

describe("PracticeNavigator", () => {
  it.each(PRACTICE_ROUTE_NAMES)(
    "registers and renders the %s screen",
    async (routeName) => {
      const expectedTitle: Record<PracticeRouteName, string> = {
        PracticeHome: "오늘 어떤 부분을 연습할까요?",
        ScoreCapture: "악보 한 마디 찍기",
        ScoreCrop: "한 마디 고르기",
        MeasureSetup: "연습 설정",
        RhythmEditor: "리듬 만들기",
        PracticePlayer: "따라 하기",
        MeasureLibrary: "내 마디",
        Settings: "설정",
      };

      await render(
        <NavigationContainer>
          <PracticeNavigator initialRouteName={routeName} />
        </NavigationContainer>,
      );

      expect(screen.getByText(expectedTitle[routeName])).toBeTruthy();
    },
  );
});
