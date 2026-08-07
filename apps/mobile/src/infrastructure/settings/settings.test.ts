import { describe, expect, it } from "vitest";

import { SqliteSettingsStore } from "./SqliteSettingsStore";

class MemoryKeyValueStorage {
  readonly values = new Map<string, string>();

  getItemSync(key: string): string | null {
    return this.values.get(key) ?? null;
  }

  setItemSync(key: string, value: string): void {
    this.values.set(key, value);
  }

  removeItemSync(key: string): boolean {
    return this.values.delete(key);
  }
}

describe("SqliteSettingsStore", () => {
  it("persists scalar settings through a synchronous key-value adapter", () => {
    const storage = new MemoryKeyValueStorage();
    const settings = new SqliteSettingsStore(storage);

    settings.set("defaultBpm", 92);
    settings.set("keepAwake", true);

    expect(settings.get("defaultBpm")).toBe(92);
    expect(settings.get("keepAwake")).toBe(true);
    expect(settings.remove("defaultBpm")).toBe(true);
    expect(settings.get("defaultBpm")).toBeUndefined();
  });

  it("rejects corrupt non-scalar stored values", () => {
    const storage = new MemoryKeyValueStorage();
    storage.values.set("bad", JSON.stringify({ nested: true }));
    const settings = new SqliteSettingsStore(storage);

    expect(() => settings.get("bad")).toThrow(/Invalid setting value/);
  });
});
