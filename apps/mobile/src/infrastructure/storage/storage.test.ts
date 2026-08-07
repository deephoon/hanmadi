import { createTimeSignature, type MeasureCard } from "@hanmadi/domain";
import type { SQLiteDatabase } from "expo-sqlite";
import { describe, expect, it } from "vitest";

import { SqliteMeasureCardRepository } from "./SqliteMeasureCardRepository";

function createCard(): MeasureCard {
  return {
    id: "card-sqlite",
    title: "저장 테스트",
    croppedImageUri: "file:///cards/sqlite.png",
    bpm: 88,
    timeSignature: createTimeSignature(4, 4),
    countMode: "both",
    rhythmEvents: [
      {
        id: "event-1",
        type: "note",
        durationTicks: 240,
        startTick: 0,
        accent: true,
        percussionSound: "woodblock",
        voiceSyllable: "타",
      },
      {
        id: "event-2",
        type: "rest",
        durationTicks: 720,
        startTick: 240,
        accent: false,
        percussionSound: "stick",
      },
    ],
    instrumentMode: "percussion",
    practiceSettings: {
      countInBars: 1,
      repeatCount: 4,
      voiceCountEnabled: true,
      rhythmVoiceEnabled: true,
      clickEnabled: true,
      percussionEnabled: true,
      startBpm: 72,
      targetBpm: 88,
      bpmStep: 4,
    },
    createdAt: "2026-08-04T01:00:00.000Z",
    updatedAt: "2026-08-04T02:00:00.000Z",
  };
}

type RecordedRun = {
  readonly source: string;
  readonly params: readonly unknown[];
};

class RecordingDatabase {
  readonly executed: string[] = [];
  readonly runs: RecordedRun[] = [];
  transactionCount = 0;
  cardRow: object | null = null;
  eventRows: object[] = [];

  async execAsync(source: string): Promise<void> {
    this.executed.push(source);
  }

  async runAsync(
    source: string,
    params: readonly unknown[],
  ): Promise<{ changes: number }> {
    this.runs.push({ source, params });
    return { changes: 1 };
  }

  async getFirstAsync<T>(source: string): Promise<T | null> {
    if (!source.includes("measure_cards")) return null;
    return this.cardRow as T | null;
  }

  async getAllAsync<T>(source: string): Promise<T[]> {
    if (!source.includes("rhythm_events")) return [];
    return this.eventRows as T[];
  }

  async withExclusiveTransactionAsync(
    task: (transaction: SQLiteDatabase) => Promise<void>,
  ) {
    this.transactionCount += 1;
    await task(this as unknown as SQLiteDatabase);
  }
}

describe("SqliteMeasureCardRepository", () => {
  it("creates versioned normalized storage tables", async () => {
    const database = new RecordingDatabase();
    const repository = new SqliteMeasureCardRepository(
      database as unknown as SQLiteDatabase,
    );

    await repository.initialize();

    expect(database.executed).toHaveLength(1);
    expect(database.executed[0]).toContain(
      "CREATE TABLE IF NOT EXISTS schema_migrations",
    );
    expect(database.executed[0]).toContain(
      "CREATE TABLE IF NOT EXISTS measure_cards",
    );
    expect(database.executed[0]).toContain(
      "CREATE TABLE IF NOT EXISTS rhythm_events",
    );
    expect(database.executed[0]).toContain("FOREIGN KEY (measure_card_id)");
  });

  it("saves the card and all events in one exclusive transaction", async () => {
    const database = new RecordingDatabase();
    const repository = new SqliteMeasureCardRepository(
      database as unknown as SQLiteDatabase,
    );

    await repository.save(createCard());

    expect(database.executed).toHaveLength(1);
    expect(database.transactionCount).toBe(1);
    expect(database.runs).toHaveLength(4);
    expect(database.runs[0]?.source).toContain("INSERT INTO measure_cards");
    expect(database.runs[1]?.source).toContain("DELETE FROM rhythm_events");
    expect(database.runs[2]?.source).toContain("INSERT INTO rhythm_events");
    expect(database.runs[3]?.source).toContain("INSERT INTO rhythm_events");
  });

  it("maps normalized SQLite rows back to a validated card", async () => {
    const database = new RecordingDatabase();
    const card = createCard();
    database.cardRow = {
      id: card.id,
      title: card.title,
      cropped_image_uri: card.croppedImageUri,
      bpm: card.bpm,
      numerator: 4,
      denominator: 4,
      ticks_per_beat: 240,
      total_measure_ticks: 960,
      count_mode: card.countMode,
      instrument_mode: card.instrumentMode,
      practice_settings_json: JSON.stringify(card.practiceSettings),
      created_at: card.createdAt,
      updated_at: card.updatedAt,
    };
    database.eventRows = card.rhythmEvents.map((event, position) => ({
      id: event.id,
      type: event.type,
      duration_ticks: event.durationTicks,
      start_tick: event.startTick,
      accent: event.accent ? 1 : 0,
      percussion_sound: event.percussionSound,
      voice_syllable: event.voiceSyllable ?? null,
      position,
    }));
    const repository = new SqliteMeasureCardRepository(
      database as unknown as SQLiteDatabase,
    );

    await expect(repository.getById(card.id)).resolves.toEqual(card);
  });

  it("rejects an out-of-scope infinite repeat count from storage", async () => {
    const database = new RecordingDatabase();
    const card = createCard();
    database.cardRow = {
      id: card.id,
      title: card.title,
      cropped_image_uri: card.croppedImageUri,
      bpm: card.bpm,
      numerator: 4,
      denominator: 4,
      ticks_per_beat: 240,
      total_measure_ticks: 960,
      count_mode: card.countMode,
      instrument_mode: card.instrumentMode,
      practice_settings_json: JSON.stringify({
        ...card.practiceSettings,
        repeatCount: "infinite",
      }),
      created_at: card.createdAt,
      updated_at: card.updatedAt,
    };
    database.eventRows = card.rhythmEvents.map((event, position) => ({
      id: event.id,
      type: event.type,
      duration_ticks: event.durationTicks,
      start_tick: event.startTick,
      accent: event.accent ? 1 : 0,
      percussion_sound: event.percussionSound,
      voice_syllable: event.voiceSyllable ?? null,
      position,
    }));
    const repository = new SqliteMeasureCardRepository(
      database as unknown as SQLiteDatabase,
    );

    await expect(repository.getById(card.id)).rejects.toMatchObject({
      code: "corrupt",
    });
  });
});
