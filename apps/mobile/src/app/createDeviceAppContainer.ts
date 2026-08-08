import { openDatabaseSync } from "expo-sqlite";
import { SQLiteStorage } from "expo-sqlite/kv-store";

import { SqliteSettingsStore } from "../infrastructure/settings/SqliteSettingsStore";
import { ExpoScreenAwakeGateway } from "../infrastructure/settings/ExpoScreenAwakeGateway";
import { ExpoMicrophonePermissionGateway } from "../infrastructure/permissions/ExpoMicrophonePermissionGateway";
import { createExpoImageWorkflowGateway } from "../infrastructure/image/createExpoImageWorkflowGateway";
import { createExpoImageAssetStore } from "../infrastructure/image/createExpoImageAssetStore";
import { SqliteMeasureCardRepository } from "../infrastructure/storage/SqliteMeasureCardRepository";
import { SqliteClickSoundRepository } from "../infrastructure/sounds/SqliteClickSoundRepository";
import {
  createExpoAudioRecordingGateway,
  createExpoClickSampleCache,
  createExpoClickSoundFileStore,
  createExpoSoundPreviewPlayer,
} from "../infrastructure/sounds/createExpoSoundInfrastructure";
import { loadNativeAudioBindings } from "../native/adapters/loadNativeAudioBindings";
import { ChantVoiceStore } from "../infrastructure/audio/ChantVoiceStore";
import { createExpoAudioMetronome } from "../infrastructure/audio/createExpoAudioMetronome";
import { UnavailableNativeTuner } from "../infrastructure/audio/UnavailableNativeTuner";
import { createAppContainer } from "./createAppContainer";

export function createDeviceAppContainer() {
  const database = openDatabaseSync("hanmadi-cards.db");
  const cards = new SqliteMeasureCardRepository(database);
  const settings = new SqliteSettingsStore(
    new SQLiteStorage("hanmadi-settings.db"),
  );

  // The cache is shared: the library fills it after recording, and the engine
  // reads from it while rendering a measure.
  const clickSamples = createExpoClickSampleCache();

  // Shared the same way: the screen that knows the measure puts the syllables
  // here, and the engine speaks them while rendering.
  const chantVoices = new ChantVoiceStore();

  const container = createAppContainer({
    bindings: loadNativeAudioBindings(),
    createDeviceAudio: () => ({
      metronome: createExpoAudioMetronome(clickSamples, chantVoices),
      tuner: new UnavailableNativeTuner(),
    }),
    chantVoices,
    cards,
    settings,
    screenAwake: new ExpoScreenAwakeGateway(),
    images: createExpoImageWorkflowGateway(),
    imageAssets: createExpoImageAssetStore(),
    microphonePermissions: new ExpoMicrophonePermissionGateway(),
    clickSounds: new SqliteClickSoundRepository(database),
    clickSoundFiles: createExpoClickSoundFileStore(),
    clickSamples,
    recorder: createExpoAudioRecordingGateway(),
    soundPreview: createExpoSoundPreviewPlayer(),
  });

  // Decoding the selected recording before the first play keeps the metronome
  // from starting on the built-in click and switching mid-practice.
  void container.soundLibrary.primeSelected();

  return container;
}
