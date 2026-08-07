import { useState } from "react";

import { useAppContainer } from "../../app/AppContainerProvider";
import type { SettingsStore } from "../../application/settings/SettingsStore";
import {
  DEFAULT_BPM_SETTING_KEY,
  KEEP_SCREEN_AWAKE_SETTING_KEY,
  REFERENCE_A4_SETTING_KEY,
} from "../../application/settings/settingKeys";
import type { SettingsViewModel } from "./viewModel";

function readNumber(
  settings: SettingsStore,
  key: string,
  fallback: number,
  minimum: number,
  maximum: number,
): number {
  try {
    const value = settings.get(key);
    return typeof value === "number" &&
      Number.isInteger(value) &&
      value >= minimum &&
      value <= maximum
      ? value
      : fallback;
  } catch {
    return fallback;
  }
}

export function useSettingsViewModel(): SettingsViewModel {
  const { settings, screenAwake } = useAppContainer();
  const [defaultBpm, setDefaultBpm] = useState(() =>
    readNumber(settings, DEFAULT_BPM_SETTING_KEY, 80, 30, 300),
  );
  const [referenceA4Hz, setReferenceA4Hz] = useState(() =>
    readNumber(settings, REFERENCE_A4_SETTING_KEY, 440, 410, 450),
  );
  const [keepScreenAwake, setKeepScreenAwake] = useState(() => {
    try {
      return settings.get(KEEP_SCREEN_AWAKE_SETTING_KEY) === true;
    } catch {
      return false;
    }
  });
  const [message, setMessage] = useState<string | null>(
    "설정은 이 기기에만 저장됩니다.",
  );

  function updateNumber(
    key: string,
    value: number,
    setter: (next: number) => void,
  ): void {
    try {
      settings.set(key, value);
      setter(value);
      setMessage("설정은 이 기기에만 저장됩니다.");
    } catch (cause) {
      setMessage(
        cause instanceof Error ? cause.message : "설정을 저장하지 못했습니다.",
      );
    }
  }

  return {
    defaultBpm,
    referenceA4Hz,
    keepScreenAwake,
    message,
    decrementDefaultBpm: () =>
      updateNumber(
        DEFAULT_BPM_SETTING_KEY,
        Math.max(30, defaultBpm - 1),
        setDefaultBpm,
      ),
    incrementDefaultBpm: () =>
      updateNumber(
        DEFAULT_BPM_SETTING_KEY,
        Math.min(300, defaultBpm + 1),
        setDefaultBpm,
      ),
    decrementReference: () =>
      updateNumber(
        REFERENCE_A4_SETTING_KEY,
        Math.max(410, referenceA4Hz - 1),
        setReferenceA4Hz,
      ),
    incrementReference: () =>
      updateNumber(
        REFERENCE_A4_SETTING_KEY,
        Math.min(450, referenceA4Hz + 1),
        setReferenceA4Hz,
      ),
    toggleKeepScreenAwake: async () => {
      const next = !keepScreenAwake;
      try {
        await screenAwake.setEnabled(next);
        settings.set(KEEP_SCREEN_AWAKE_SETTING_KEY, next);
        setKeepScreenAwake(next);
        setMessage("설정은 이 기기에만 저장됩니다.");
      } catch (cause) {
        setMessage(
          cause instanceof Error
            ? cause.message
            : "화면 켜짐 설정을 적용하지 못했습니다.",
        );
      }
    },
  };
}
