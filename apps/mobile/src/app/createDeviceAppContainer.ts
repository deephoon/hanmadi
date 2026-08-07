import { openDatabaseSync } from "expo-sqlite";
import { SQLiteStorage } from "expo-sqlite/kv-store";

import { SqliteSettingsStore } from "../infrastructure/settings/SqliteSettingsStore";
import { ExpoScreenAwakeGateway } from "../infrastructure/settings/ExpoScreenAwakeGateway";
import { ExpoMicrophonePermissionGateway } from "../infrastructure/permissions/ExpoMicrophonePermissionGateway";
import { createExpoImageWorkflowGateway } from "../infrastructure/image/createExpoImageWorkflowGateway";
import { createExpoImageAssetStore } from "../infrastructure/image/createExpoImageAssetStore";
import { SqliteMeasureCardRepository } from "../infrastructure/storage/SqliteMeasureCardRepository";
import { loadNativeAudioBindings } from "../native/adapters/loadNativeAudioBindings";
import { createAppContainer } from "./createAppContainer";

export function createDeviceAppContainer() {
  const cards = new SqliteMeasureCardRepository(
    openDatabaseSync("hanmadi-cards.db"),
  );
  const settings = new SqliteSettingsStore(
    new SQLiteStorage("hanmadi-settings.db"),
  );

  return createAppContainer({
    bindings: loadNativeAudioBindings(),
    cards,
    settings,
    screenAwake: new ExpoScreenAwakeGateway(),
    images: createExpoImageWorkflowGateway(),
    imageAssets: createExpoImageAssetStore(),
    microphonePermissions: new ExpoMicrophonePermissionGateway(),
  });
}
