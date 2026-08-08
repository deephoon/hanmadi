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
  created_at TEXT NOT NULL
);
`;

type ClickSoundRow = {
  readonly id: unknown;
  readonly name: unknown;
  readonly uri: unknown;
  readonly duration_ms: unknown;
  readonly created_at: unknown;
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

/**
 * Rows are parsed defensively, like `SqliteMeasureCardRepository`: a row that
 * cannot be trusted must fail loudly instead of reaching the audio engine.
 */
export class SqliteClickSoundRepository implements ClickSoundRepository {
  constructor(private readonly database: SQLiteDatabase) {
    this.database.execSync(SCHEMA);
  }

  async list(): Promise<readonly ClickSound[]> {
    const rows = await this.database.getAllAsync<ClickSoundRow>(
      "SELECT id, name, uri, duration_ms, created_at FROM click_sounds ORDER BY created_at DESC",
    );

    return rows.map((row) => ({
      id: readText(row.id, "id", row.id),
      name: readText(row.name, "name", row.id),
      kind: "recorded" as const,
      uri: readText(row.uri, "uri", row.id),
      durationMs:
        typeof row.duration_ms === "number" && row.duration_ms >= 0
          ? row.duration_ms
          : 0,
      createdAt: readText(row.created_at, "created_at", row.id),
    }));
  }

  async save(sound: ClickSound): Promise<void> {
    await this.database.runAsync(
      `INSERT OR REPLACE INTO click_sounds(id, name, uri, duration_ms, created_at)
       VALUES (?, ?, ?, ?, ?)`,
      [
        sound.id,
        sound.name,
        sound.uri,
        Math.round(sound.durationMs),
        sound.createdAt,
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

  async remove(soundId: string): Promise<boolean> {
    const result = await this.database.runAsync(
      "DELETE FROM click_sounds WHERE id = ?",
      [soundId],
    );
    return result.changes > 0;
  }
}
