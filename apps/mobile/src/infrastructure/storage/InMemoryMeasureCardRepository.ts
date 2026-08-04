import type { MeasureCard } from "@hanmadi/domain";

import type { MeasureCardRepository } from "../../application/repositories/MeasureCardRepository";

export function cloneMeasureCard(card: MeasureCard): MeasureCard {
  return {
    ...card,
    timeSignature: { ...card.timeSignature },
    rhythmEvents: card.rhythmEvents.map((event) => ({ ...event })),
    practiceSettings: { ...card.practiceSettings },
  };
}

export class InMemoryMeasureCardRepository implements MeasureCardRepository {
  private readonly cards = new Map<string, MeasureCard>();

  async list(): Promise<readonly MeasureCard[]> {
    return [...this.cards.values()]
      .sort((left, right) => right.updatedAt.localeCompare(left.updatedAt))
      .map(cloneMeasureCard);
  }

  async getById(id: string): Promise<MeasureCard | null> {
    const card = this.cards.get(id);
    return card ? cloneMeasureCard(card) : null;
  }

  async save(card: MeasureCard): Promise<void> {
    this.cards.set(card.id, cloneMeasureCard(card));
  }

  async remove(id: string): Promise<boolean> {
    return this.cards.delete(id);
  }
}
