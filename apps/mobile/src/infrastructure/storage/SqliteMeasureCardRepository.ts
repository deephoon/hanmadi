import {
  createTimeSignature,
  validateMeasure,
  type CountMode,
  type InstrumentMode,
  type MeasureCard,
  type PercussionSound,
  type PracticeSettings,
  type RhythmEvent,
  type RhythmEventType,
} from "@hanmadi/domain";
import type { SQLiteDatabase } from "expo-sqlite";

import {
  RepositoryError,
  type MeasureCardRepository,
} from "../../application/repositories/MeasureCardRepository";

const SCHEMA = `
PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS schema_migrations (
  version INTEGER PRIMARY KEY NOT NULL,
  applied_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS measure_cards (
  id TEXT PRIMARY KEY NOT NULL,
  title TEXT NOT NULL,
  cropped_image_uri TEXT NOT NULL,
  bpm INTEGER NOT NULL,
  numerator INTEGER NOT NULL,
  denominator INTEGER NOT NULL,
  ticks_per_beat INTEGER NOT NULL,
  total_measure_ticks INTEGER NOT NULL,
  count_mode TEXT NOT NULL,
  instrument_mode TEXT NOT NULL,
  practice_settings_json TEXT NOT NULL,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS rhythm_events (
  measure_card_id TEXT NOT NULL,
  id TEXT NOT NULL,
  type TEXT NOT NULL,
  duration_ticks INTEGER NOT NULL,
  start_tick INTEGER NOT NULL,
  accent INTEGER NOT NULL,
  percussion_sound TEXT NOT NULL,
  voice_syllable TEXT,
  position INTEGER NOT NULL,
  PRIMARY KEY (measure_card_id, id),
  FOREIGN KEY (measure_card_id) REFERENCES measure_cards(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS rhythm_events_card_position
ON rhythm_events(measure_card_id, position);

INSERT OR IGNORE INTO schema_migrations(version, applied_at)
VALUES (1, strftime('%Y-%m-%dT%H:%M:%fZ', 'now'));
`;

const SELECT_CARDS = `
SELECT id, title, cropped_image_uri, bpm, numerator, denominator,
       ticks_per_beat, total_measure_ticks, count_mode, instrument_mode,
       practice_settings_json, created_at, updated_at
FROM measure_cards
`;

const SELECT_EVENTS = `
SELECT id, type, duration_ticks, start_tick, accent, percussion_sound,
       voice_syllable, position
FROM rhythm_events
WHERE measure_card_id = ?
ORDER BY position ASC
`;

type CardRow = {
  readonly id: string;
  readonly title: string;
  readonly cropped_image_uri: string;
  readonly bpm: number;
  readonly numerator: number;
  readonly denominator: number;
  readonly ticks_per_beat: number;
  readonly total_measure_ticks: number;
  readonly count_mode: string;
  readonly instrument_mode: string;
  readonly practice_settings_json: string;
  readonly created_at: string;
  readonly updated_at: string;
};

type RhythmEventRow = {
  readonly id: string;
  readonly type: string;
  readonly duration_ticks: number;
  readonly start_tick: number;
  readonly accent: number;
  readonly percussion_sound: string;
  readonly voice_syllable: string | null;
  readonly position: number;
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function isFiniteNumber(value: unknown): value is number {
  return typeof value === "number" && Number.isFinite(value);
}

function isBoolean(value: unknown): value is boolean {
  return typeof value === "boolean";
}

function parsePracticeSettings(encoded: string): PracticeSettings {
  let value: unknown;
  try {
    value = JSON.parse(encoded);
  } catch (cause) {
    throw new RepositoryError("corrupt", "Practice settings JSON is invalid", {
      cause,
    });
  }

  if (!isRecord(value))
    throw new RepositoryError("corrupt", "Practice settings are invalid");
  const repeatCount = value.repeatCount;
  if (
    !Number.isInteger(value.countInBars) ||
    !Number.isInteger(repeatCount) ||
    Number(repeatCount) <= 0 ||
    !isBoolean(value.voiceCountEnabled) ||
    !isBoolean(value.rhythmVoiceEnabled) ||
    !isBoolean(value.clickEnabled) ||
    !isBoolean(value.percussionEnabled) ||
    !isFiniteNumber(value.startBpm) ||
    !isFiniteNumber(value.targetBpm) ||
    !isFiniteNumber(value.bpmStep)
  ) {
    throw new RepositoryError("corrupt", "Practice settings are invalid");
  }

  return {
    countInBars: Number(value.countInBars),
    repeatCount: Number(repeatCount),
    voiceCountEnabled: value.voiceCountEnabled,
    rhythmVoiceEnabled: value.rhythmVoiceEnabled,
    clickEnabled: value.clickEnabled,
    percussionEnabled: value.percussionEnabled,
    startBpm: value.startBpm,
    targetBpm: value.targetBpm,
    bpmStep: value.bpmStep,
  };
}

function parseCountMode(value: string): CountMode {
  if (
    value === "number" ||
    value === "rhythm" ||
    value === "both" ||
    value === "click"
  ) {
    return value;
  }
  throw new RepositoryError("corrupt", `Invalid count mode: ${value}`);
}

function parseInstrumentMode(value: string): InstrumentMode {
  if (value === "melodic" || value === "percussion") return value;
  throw new RepositoryError("corrupt", `Invalid instrument mode: ${value}`);
}

function parseEventType(value: string): RhythmEventType {
  if (value === "note" || value === "rest") return value;
  throw new RepositoryError("corrupt", `Invalid rhythm event type: ${value}`);
}

function parsePercussionSound(value: string): PercussionSound {
  if (
    value === "stick" ||
    value === "clap" ||
    value === "cowbell" ||
    value === "kick" ||
    value === "woodblock"
  ) {
    return value;
  }
  throw new RepositoryError("corrupt", `Invalid percussion sound: ${value}`);
}

function mapEvent(row: RhythmEventRow): RhythmEvent {
  const baseEvent: RhythmEvent = {
    id: row.id,
    type: parseEventType(row.type),
    durationTicks: row.duration_ticks,
    startTick: row.start_tick,
    accent: row.accent === 1,
    percussionSound: parsePercussionSound(row.percussion_sound),
  };
  return row.voice_syllable === null
    ? baseEvent
    : { ...baseEvent, voiceSyllable: row.voice_syllable };
}

function mapCard(
  row: CardRow,
  eventRows: readonly RhythmEventRow[],
): MeasureCard {
  const timeSignature = createTimeSignature(row.numerator, row.denominator);
  if (
    row.ticks_per_beat !== timeSignature.ticksPerBeat ||
    row.total_measure_ticks !== timeSignature.totalMeasureTicks
  ) {
    throw new RepositoryError(
      "corrupt",
      `Stored tick values are invalid for card ${row.id}`,
    );
  }
  if (!Number.isInteger(row.bpm) || row.bpm < 30 || row.bpm > 300) {
    throw new RepositoryError(
      "corrupt",
      `Stored BPM is invalid for card ${row.id}`,
    );
  }

  const rhythmEvents = eventRows.map(mapEvent);
  const validation = validateMeasure(rhythmEvents, timeSignature);
  if (
    validation.status === "invalid" ||
    validation.status === "overflow" ||
    validation.status === "overlap"
  ) {
    throw new RepositoryError(
      "corrupt",
      `Stored rhythm is invalid for card ${row.id}`,
    );
  }

  return {
    id: row.id,
    title: row.title,
    croppedImageUri: row.cropped_image_uri,
    bpm: row.bpm,
    timeSignature,
    countMode: parseCountMode(row.count_mode),
    rhythmEvents,
    instrumentMode: parseInstrumentMode(row.instrument_mode),
    practiceSettings: parsePracticeSettings(row.practice_settings_json),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function mapStorageError(cause: unknown): RepositoryError {
  if (cause instanceof RepositoryError) return cause;
  const message = cause instanceof Error ? cause.message : String(cause);
  if (/SQLITE_FULL|database or disk is full/i.test(message)) {
    return new RepositoryError("full", "Device storage is full", { cause });
  }
  return new RepositoryError("unknown", "SQLite operation failed", { cause });
}

export class SqliteMeasureCardRepository implements MeasureCardRepository {
  private initialization: Promise<void> | null = null;

  constructor(private readonly database: SQLiteDatabase) {}

  async initialize(): Promise<void> {
    if (!this.initialization) {
      this.initialization = this.database
        .execAsync(SCHEMA)
        .catch((cause: unknown) => {
          throw mapStorageError(cause);
        });
    }
    await this.initialization;
  }

  async list(): Promise<readonly MeasureCard[]> {
    try {
      await this.initialize();
      const rows = await this.database.getAllAsync<CardRow>(
        `${SELECT_CARDS} ORDER BY updated_at DESC`,
        [],
      );
      return await Promise.all(rows.map((row) => this.mapRowWithEvents(row)));
    } catch (cause) {
      throw mapStorageError(cause);
    }
  }

  async getById(id: string): Promise<MeasureCard | null> {
    try {
      await this.initialize();
      const row = await this.database.getFirstAsync<CardRow>(
        `${SELECT_CARDS} WHERE id = ?`,
        [id],
      );
      return row ? await this.mapRowWithEvents(row) : null;
    } catch (cause) {
      throw mapStorageError(cause);
    }
  }

  async save(card: MeasureCard): Promise<void> {
    try {
      await this.initialize();
      await this.database.withExclusiveTransactionAsync(async (transaction) => {
        await transaction.runAsync(
          `INSERT INTO measure_cards (
             id, title, cropped_image_uri, bpm, numerator, denominator,
             ticks_per_beat, total_measure_ticks, count_mode, instrument_mode,
             practice_settings_json, created_at, updated_at
           ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
           ON CONFLICT(id) DO UPDATE SET
             title = excluded.title,
             cropped_image_uri = excluded.cropped_image_uri,
             bpm = excluded.bpm,
             numerator = excluded.numerator,
             denominator = excluded.denominator,
             ticks_per_beat = excluded.ticks_per_beat,
             total_measure_ticks = excluded.total_measure_ticks,
             count_mode = excluded.count_mode,
             instrument_mode = excluded.instrument_mode,
             practice_settings_json = excluded.practice_settings_json,
             updated_at = excluded.updated_at`,
          [
            card.id,
            card.title,
            card.croppedImageUri,
            card.bpm,
            card.timeSignature.numerator,
            card.timeSignature.denominator,
            card.timeSignature.ticksPerBeat,
            card.timeSignature.totalMeasureTicks,
            card.countMode,
            card.instrumentMode,
            JSON.stringify(card.practiceSettings),
            card.createdAt,
            card.updatedAt,
          ],
        );
        await transaction.runAsync(
          "DELETE FROM rhythm_events WHERE measure_card_id = ?",
          [card.id],
        );

        for (const [position, event] of card.rhythmEvents.entries()) {
          await transaction.runAsync(
            `INSERT INTO rhythm_events (
               measure_card_id, id, type, duration_ticks, start_tick, accent,
               percussion_sound, voice_syllable, position
             ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [
              card.id,
              event.id,
              event.type,
              event.durationTicks,
              event.startTick,
              event.accent ? 1 : 0,
              event.percussionSound,
              event.voiceSyllable ?? null,
              position,
            ],
          );
        }
      });
    } catch (cause) {
      throw mapStorageError(cause);
    }
  }

  async remove(id: string): Promise<boolean> {
    try {
      await this.initialize();
      const result = await this.database.runAsync(
        "DELETE FROM measure_cards WHERE id = ?",
        [id],
      );
      return result.changes > 0;
    } catch (cause) {
      throw mapStorageError(cause);
    }
  }

  private async mapRowWithEvents(row: CardRow): Promise<MeasureCard> {
    const eventRows = await this.database.getAllAsync<RhythmEventRow>(
      SELECT_EVENTS,
      [row.id],
    );
    return mapCard(row, eventRows);
  }
}
