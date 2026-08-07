import { activateKeepAwakeAsync, deactivateKeepAwake } from "expo-keep-awake";

import type { ScreenAwakeGateway } from "../../application/settings/ScreenAwakeGateway";

const HANMADI_KEEP_AWAKE_TAG = "hanmadi-practice";

export class ExpoScreenAwakeGateway implements ScreenAwakeGateway {
  async setEnabled(enabled: boolean): Promise<void> {
    if (enabled) {
      await activateKeepAwakeAsync(HANMADI_KEEP_AWAKE_TAG);
      return;
    }
    await deactivateKeepAwake(HANMADI_KEEP_AWAKE_TAG);
  }
}
