import type {
  SettingsStore,
  SettingValue,
} from "../../application/settings/SettingsStore";

function isSettingValue(value: unknown): value is SettingValue {
  return (
    typeof value === "boolean" ||
    typeof value === "number" ||
    typeof value === "string"
  );
}

export type MmkvStorage = {
  getString(key: string): string | undefined;
  set(key: string, value: string): void;
  delete(key: string): void;
  contains(key: string): boolean;
};

/**
 * Adapter for an injected react-native-mmkv instance. Device production uses
 * SqliteSettingsStore; this adapter remains available without pretending an
 * in-memory Map is persistent storage.
 */
export class MmkvSettingsStore implements SettingsStore {
  constructor(private readonly storage: MmkvStorage) {}

  get(key: string): SettingValue | undefined {
    const encoded = this.storage.getString(key);
    if (encoded === undefined) return undefined;

    const decoded: unknown = JSON.parse(encoded);
    if (!isSettingValue(decoded))
      throw new Error(`Invalid setting value for ${key}`);
    return decoded;
  }

  set(key: string, value: SettingValue): void {
    this.storage.set(key, JSON.stringify(value));
  }

  remove(key: string): boolean {
    if (!this.storage.contains(key)) return false;
    this.storage.delete(key);
    return true;
  }
}
