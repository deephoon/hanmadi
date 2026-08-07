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

// Temporary in-memory implementation for Expo Go UI testing
export class MmkvSettingsStore implements SettingsStore {
  private readonly storage = new Map<string, string>();

  get(key: string): SettingValue | undefined {
    const encoded = this.storage.get(key);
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
    return this.storage.delete(key);
  }
}
