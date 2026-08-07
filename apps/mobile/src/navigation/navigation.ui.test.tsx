import { fireEvent, render, screen } from "@testing-library/react-native";
import {
  NavigationContainer,
  createNavigationContainerRef,
} from "@react-navigation/native";
import { describe, expect, it } from "@jest/globals";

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
        <NavigationContainer ref={navigationRef}>
          <PracticeNavigator initialRouteName={routeName} />
        </NavigationContainer>,
      );

      expect(navigationRef.getCurrentRoute()?.name).toBe(routeName);
    },
  );
});
