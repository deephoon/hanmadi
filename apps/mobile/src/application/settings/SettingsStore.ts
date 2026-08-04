export type SettingValue = boolean | number | string;

export interface SettingsStore {
  get(key: string): SettingValue | undefined;
  set(key: string, value: SettingValue): void;
  remove(key: string): boolean;
}

