import type { MMKV } from "react-native-mmkv";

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

export class MmkvSettingsStore implements SettingsStore {
  constructor(private readonly storage: MMKV) {}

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
    return this.storage.remove(key);
  }
}
