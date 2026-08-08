import type { SQLiteDatabase } from "expo-sqlite";
import { describe, expect, it } from "vitest";

import { SqliteClickSoundRepository } from "./SqliteClickSoundRepository";

type RecordedRun = {
  readonly source: string;
  readonly params: readonly unknown[];
};

/**
 * Mirrors `RecordingDatabase` in the storage tests: enough of the expo-sqlite
 * surface to assert what SQL the repository emits, without a real database.
 */
class RecordingDatabase {
  readonly executed: string[] = [];
  readonly runs: RecordedRun[] = [];
  rows: object[] = [];

  constructor(private readonly columns: string[]) {}

  execSync(source: string): void {
    this.executed.push(source);
    const added = /ADD COLUMN (\w+)/.exec(source);
    if (added?.[1]) this.columns.push(added[1]);
  }

  getAllSync<T>(source: string): T[] {
    if (!source.includes("table_info")) return [];
    return this.columns.map((name) => ({ name })) as T[];
  }

  async getAllAsync<T>(): Promise<T[]> {
    return this.rows as T[];
  }

  async runAsync(
    source: string,
    params: readonly unknown[],
  ): Promise<{ changes: number }> {
    this.runs.push({ source, params });
    return { changes: 1 };
  }

  asDatabase(): SQLiteDatabase {
    return this as unknown as SQLiteDatabase;
  }
}

describe("SqliteClickSoundRepository", () => {
  it("adds the columns a table created before trimming and chanting lacks", () => {
    const database = new RecordingDatabase([
      "id",
      "name",
      "uri",
      "duration_ms",
      "created_at",
    ]);

    new SqliteClickSoundRepository(database.asDatabase());

    const migrations = database.executed.filter((source) =>
      source.includes("ADD COLUMN"),
    );
    expect(migrations).toHaveLength(3);
    expect(migrations.join(" ")).toContain("trim_start_ms");
    expect(migrations.join(" ")).toContain("trim_end_ms");
    expect(migrations.join(" ")).toContain("chant_syllable TEXT");
  });

  it("leaves an already-migrated table alone", () => {
    const database = new RecordingDatabase([
      "id",
      "name",
      "uri",
      "duration_ms",
      "created_at",
      "trim_start_ms",
      "trim_end_ms",
      "chant_syllable",
    ]);

    new SqliteClickSoundRepository(database.asDatabase());

    expect(
      database.executed.filter((source) => source.includes("ADD COLUMN")),
    ).toHaveLength(0);
  });

  it("writes the trim point and reports whether a row changed", async () => {
    const database = new RecordingDatabase(["id"]);
    const repository = new SqliteClickSoundRepository(database.asDatabase());

    const updated = await repository.updateTrim("sound-1", 120);

    expect(updated).toBe(true);
    const run = database.runs.at(-1);
    expect(run?.source).toContain("trim_start_ms = ?");
    expect(run?.params).toEqual([120, null, "sound-1"]);
  });

  it("reads a stored trim point back and omits it when unset", async () => {
    const database = new RecordingDatabase(["id"]);
    const repository = new SqliteClickSoundRepository(database.asDatabase());
    database.rows = [
      {
        id: "sound-1",
        name: "내 소리",
        uri: "file:///sounds/sound-1.wav",
        duration_ms: 600,
        created_at: "2026-08-08T00:00:00.000Z",
        trim_start_ms: 120,
        trim_end_ms: null,
      },
    ];

    const [sound] = await repository.list();

    expect(sound?.trimStartMs).toBe(120);
    expect(sound && "trimEndMs" in sound).toBe(false);
  });

  it("round-trips the syllable a chant recording says", async () => {
    const database = new RecordingDatabase(["id"]);
    const repository = new SqliteClickSoundRepository(database.asDatabase());
    database.rows = [
      {
        id: "sound-1",
        name: "토",
        uri: "file:///sounds/sound-1.wav",
        duration_ms: 400,
        created_at: "2026-08-09T00:00:00.000Z",
        trim_start_ms: null,
        trim_end_ms: null,
        chant_syllable: "토",
      },
    ];

    const [sound] = await repository.list();

    expect(sound?.chantSyllable).toBe("토");
  });
});
