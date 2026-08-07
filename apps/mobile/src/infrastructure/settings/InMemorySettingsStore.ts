import type {
  SettingsStore,
  SettingValue,
} from "../../application/settings/SettingsStore";

export class InMemorySettingsStore implements SettingsStore {
  private readonly values = new Map<string, SettingValue>();

  get(key: string): SettingValue | undefined {
    return this.values.get(key);
  }

  set(key: string, value: SettingValue): void {
    this.values.set(key, value);
  }

  remove(key: string): boolean {
    return this.values.delete(key);
  }
}
