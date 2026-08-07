import type {
  SettingsStore,
  SettingValue,
} from "../../application/settings/SettingsStore";

export type SynchronousKeyValueStorage = {
  getItemSync(key: string): string | null;
  setItemSync(key: string, value: string): void;
  removeItemSync(key: string): boolean;
};

export class SqliteSettingsStore implements SettingsStore {
  constructor(private readonly storage: SynchronousKeyValueStorage) {}

  get(key: string): SettingValue | undefined {
    const encoded = this.storage.getItemSync(key);
    if (encoded === null) return undefined;
    const value: unknown = JSON.parse(encoded);
    if (
      typeof value !== "boolean" &&
      typeof value !== "number" &&
      typeof value !== "string"
    ) {
      throw new Error(`Invalid setting value for ${key}`);
    }
    return value;
  }

  set(key: string, value: SettingValue): void {
    this.storage.setItemSync(key, JSON.stringify(value));
  }

  remove(key: string): boolean {
    return this.storage.removeItemSync(key);
  }
}
