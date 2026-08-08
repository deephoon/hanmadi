import type { SQLiteDatabase } from "expo-sqlite";

import type { ClickSound } from "../../application/sounds/ClickSound";
import {
  ClickSoundRepositoryError,
  type ClickSoundRepository,
} from "../../application/sounds/ClickSoundRepository";

const SCHEMA = `
CREATE TABLE IF NOT EXISTS click_sounds (
  id TEXT PRIMARY KEY NOT NULL,
  name TEXT NOT NULL,
  uri TEXT NOT NULL,
  duration_ms INTEGER NOT NULL,
  created_at TEXT NOT NULL,
  trim_start_ms INTEGER,
  trim_end_ms INTEGER,
  chant_syllable TEXT
);
`;

/** Columns added after the first release; older devices still lack them. */
const ADDED_COLUMNS = [
  { name: "trim_start_ms", type: "INTEGER" },
  { name: "trim_end_ms", type: "INTEGER" },
  { name: "chant_syllable", type: "TEXT" },
] as const;

type ClickSoundRow = {
  readonly id: unknown;
  readonly name: unknown;
  readonly uri: unknown;
  readonly duration_ms: unknown;
  readonly created_at: unknown;
  readonly trim_start_ms: unknown;
  readonly trim_end_ms: unknown;
  readonly chant_syllable: unknown;
};

function readText(value: unknown, column: string, id: unknown): string {
  if (typeof value !== "string" || value.length === 0) {
    throw new ClickSoundRepositoryError(
      "corrupt",
      `Sound ${String(id)} has an invalid ${column}`,
    );
  }
  return value;
}

/** A missing or nonsensical trim point means "no trim", not a corrupt row. */
function readOptionalMs(value: unknown): number | undefined {
  return typeof value === "number" && Number.isFinite(value) && value >= 0
    ? value
    : undefined;
}

/**
 * Rows are parsed defensively, like `SqliteMeasureCardRepository`: a row that
 * cannot be trusted must fail loudly instead of reaching the audio engine.
 */
export class SqliteClickSoundRepository implements ClickSoundRepository {
  constructor(private readonly database: SQLiteDatabase) {
    this.database.execSync(SCHEMA);
    this.addMissingColumns();
  }

  /**
   * `CREATE TABLE IF NOT EXISTS` leaves an existing table alone, so a device
   * that recorded sounds before trimming or chanting shipped needs the columns
   * added.
   */
  private addMissingColumns(): void {
    const existing = new Set(
      this.database
        .getAllSync<{ readonly name: unknown }>(
          "PRAGMA table_info(click_sounds)",
        )
        .map((column) => String(column.name)),
    );

    for (const column of ADDED_COLUMNS) {
      if (existing.has(column.name)) continue;
      this.database.execSync(
        `ALTER TABLE click_sounds ADD COLUMN ${column.name} ${column.type}`,
      );
    }
  }

  async list(): Promise<readonly ClickSound[]> {
    const rows = await this.database.getAllAsync<ClickSoundRow>(
      `SELECT id, name, uri, duration_ms, created_at, trim_start_ms, trim_end_ms, chant_syllable
       FROM click_sounds ORDER BY created_at DESC`,
    );

    return rows.map((row) => {
      const trimStartMs = readOptionalMs(row.trim_start_ms);
      const trimEndMs = readOptionalMs(row.trim_end_ms);
      const chantSyllable =
        typeof row.chant_syllable === "string" && row.chant_syllable.length > 0
          ? row.chant_syllable
          : undefined;

      return {
        id: readText(row.id, "id", row.id),
        name: readText(row.name, "name", row.id),
        kind: "recorded" as const,
        uri: readText(row.uri, "uri", row.id),
        durationMs:
          typeof row.duration_ms === "number" && row.duration_ms >= 0
            ? row.duration_ms
            : 0,
        createdAt: readText(row.created_at, "created_at", row.id),
        ...(trimStartMs === undefined ? {} : { trimStartMs }),
        ...(trimEndMs === undefined ? {} : { trimEndMs }),
        ...(chantSyllable === undefined ? {} : { chantSyllable }),
      };
    });
  }

  async save(sound: ClickSound): Promise<void> {
    await this.database.runAsync(
      `INSERT OR REPLACE INTO click_sounds(id, name, uri, duration_ms, created_at, trim_start_ms, trim_end_ms, chant_syllable)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        sound.id,
        sound.name,
        sound.uri,
        Math.round(sound.durationMs),
        sound.createdAt ?? new Date(0).toISOString(),
        sound.trimStartMs ?? null,
        sound.trimEndMs ?? null,
        sound.chantSyllable ?? null,
      ],
    );
  }

  async rename(soundId: string, name: string): Promise<boolean> {
    const result = await this.database.runAsync(
      "UPDATE click_sounds SET name = ? WHERE id = ?",
      [name, soundId],
    );
    return result.changes > 0;
  }

  async updateTrim(
    soundId: string,
    trimStartMs?: number,
    trimEndMs?: number,
  ): Promise<boolean> {
    const result = await this.database.runAsync(
      "UPDATE click_sounds SET trim_start_ms = ?, trim_end_ms = ? WHERE id = ?",
      [trimStartMs ?? null, trimEndMs ?? null, soundId],
    );
    return result.changes > 0;
  }

  async remove(soundId: string): Promise<boolean> {
    const result = await this.database.runAsync(
      "DELETE FROM click_sounds WHERE id = ?",
      [soundId],
    );
    return result.changes > 0;
  }
}
