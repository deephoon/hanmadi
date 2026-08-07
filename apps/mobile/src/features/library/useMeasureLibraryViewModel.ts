import { useCallback, useEffect, useState } from "react";

import { useAppContainer } from "../../app/AppContainerProvider";
import type { MeasureCardRepository } from "../../application/repositories/MeasureCardRepository";
import type { MeasureLibraryViewModel } from "./viewModel";

type LibraryState = Pick<
  MeasureLibraryViewModel,
  "status" | "cards" | "message"
>;

async function readLibraryState(
  cards: MeasureCardRepository,
): Promise<LibraryState> {
  try {
    const storedCards = await cards.list();
    return {
      status: storedCards.length === 0 ? "empty" : "ready",
      cards: storedCards.map((card) => ({
        id: card.id,
        title: card.title,
        bpm: card.bpm,
        meterLabel: `${card.timeSignature.numerator}/${card.timeSignature.denominator}`,
      })),
      message: null,
    };
  } catch (cause) {
    return {
      status: "error",
      cards: [],
      message:
        cause instanceof Error
          ? cause.message
          : "저장된 마디를 불러오지 못했습니다.",
    };
  }
}

export type UseMeasureLibraryViewModelOptions = {
  readonly onOpen: (cardId: string) => void;
};

export function useMeasureLibraryViewModel(
  options: UseMeasureLibraryViewModelOptions,
): MeasureLibraryViewModel {
  const { cards, practiceSession } = useAppContainer();
  const [state, setState] = useState<LibraryState>({
    status: "loading",
    cards: [],
    message: null,
  });

  const refresh = useCallback(async () => {
    setState(await readLibraryState(cards));
  }, [cards]);

  useEffect(() => {
    let active = true;
    void readLibraryState(cards).then((nextState) => {
      if (active) setState(nextState);
    });
    return () => {
      active = false;
    };
  }, [cards]);

  return {
    ...state,
    openCard: async (cardId) => {
      const card = await practiceSession.open(cardId);
      if (!card) {
        setState((current) => ({
          ...current,
          status: "error",
          message: "저장된 마디를 찾을 수 없습니다.",
        }));
        return;
      }
      options.onOpen(cardId);
    },
    deleteCard: async (cardId) => {
      await practiceSession.delete(cardId);
      await refresh();
    },
    retry: () => {
      setState((current) => ({ ...current, status: "loading", message: null }));
      void refresh();
    },
  };
}
