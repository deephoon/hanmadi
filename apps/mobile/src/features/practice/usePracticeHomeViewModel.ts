import { useFocusEffect } from "@react-navigation/native";
import { useCallback, useState } from "react";

import { useAppContainer } from "../../app/AppContainerProvider";
import type { PracticeHomeViewModel } from "./viewModel";

export type UsePracticeHomeViewModelOptions = Pick<
  PracticeHomeViewModel,
  "startCapture" | "openLibrary" | "openSettings" | "openCard"
>;

export function usePracticeHomeViewModel(
  options: UsePracticeHomeViewModelOptions,
): PracticeHomeViewModel {
  const { cards } = useAppContainer();
  const [state, setState] = useState<
    Pick<PracticeHomeViewModel, "status" | "message" | "recentCards">
  >({ status: "loading", message: null, recentCards: [] });

  useFocusEffect(
    useCallback(() => {
      let active = true;
      cards
        .list()
        .then((storedCards) => {
          if (!active) return;
          setState({
            status: storedCards.length === 0 ? "empty" : "ready",
            message: null,
            recentCards: storedCards.slice(0, 3).map((card) => ({
              id: card.id,
              title: card.title,
              bpm: card.bpm,
              meterLabel: `${card.timeSignature.numerator}/${card.timeSignature.denominator}`,
            })),
          });
        })
        .catch((cause: unknown) => {
          if (!active) return;
          setState({
            status: "error",
            message:
              cause instanceof Error
                ? cause.message
                : "최근 연습을 불러오지 못했습니다.",
            recentCards: [],
          });
        });

      return () => {
        active = false;
      };
    }, [cards]),
  );

  return { ...state, ...options };
}
