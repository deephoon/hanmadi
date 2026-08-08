import { Directory, File, Paths } from "expo-file-system";
import { Platform } from "react-native";

import type { ClickSoundFileStore } from "../../application/sounds/createSoundLibrary";
import { prepareClickSample } from "../audio/sampleProcessing";
import { decodeWav } from "../audio/wav";
import type { SoundPreviewPlayer } from "../../application/sounds/SoundPreviewPlayer";
import { ClickSampleCache } from "./ClickSampleCache";
import { ExpoAudioRecordingGateway } from "./ExpoAudioRecordingGateway";
import {
  flatRecordingOptions,
  nestedRecordingOptions,
} from "./recordingOptions";
import { harvestPcm } from "./harvestPcm";

function loadExpoAudio(): typeof import("expo-audio") {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  return require("expo-audio") as typeof import("expo-audio");
}

function soundDirectory(): Directory {
  return new Directory(Paths.document, "hanmadi", "sounds");
}

function recordingPlatform() {
  return Platform.OS === "ios" ? "ios" : "android";
}

/**
 * Plays a stored sound once. A dedicated player is used so a preview never
 * touches the pair the metronome is handing playback between.
 */
export function createExpoSoundPreviewPlayer(): SoundPreviewPlayer {
  let current: { remove(): void; play(): void; pause(): void } | null = null;

  return {
    play: async (uri, trimStartMs) => {
      current?.remove();
      const player = loadExpoAudio().createAudioPlayer({ uri });
      current = player;
      if (trimStartMs !== undefined && trimStartMs > 0) {
        // `seekTo` is in seconds; the trim point is stored in milliseconds.
        await player.seekTo(trimStartMs / 1000);
      }
      player.play();
    },
    stop: async () => {
      current?.pause();
      current?.remove();
      current = null;
    },
  };
}

/** Wires the recording gateway to the Expo audio session and recorder. */
export function createExpoAudioRecordingGateway(): ExpoAudioRecordingGateway {
  return new ExpoAudioRecordingGateway({
    setRecordingAllowed: async (allowed) => {
      await loadExpoAudio().setAudioModeAsync({
        allowsRecording: allowed,
        playsInSilentMode: true,
        shouldPlayInBackground: false,
        // Recording wants exclusive use; playback goes back to mixing after.
        interruptionMode: allowed ? "doNotMix" : "mixWithOthers",
      });
    },
    createRecorder: () =>
      new (loadExpoAudio().AudioModule.AudioRecorder)(
        flatRecordingOptions(recordingPlatform()) as never,
      ) as never,
    prepareOptions: () => nestedRecordingOptions(recordingPlatform()),
    now: () => Date.now(),
  });
}

export function createExpoClickSoundFileStore(): ClickSoundFileStore {
  const root = soundDirectory();

  return {
    persist: async (sourceUri, assetKey) => {
      root.create({ intermediates: true, idempotent: true });

      const extension = sourceUri.endsWith(".m4a") ? "m4a" : "wav";
      const destination = new File(root, `${assetKey}.${extension}`);
      if (destination.exists) destination.delete();
      new File(sourceUri).copy(destination);
      return destination.uri;
    },

    remove: async (uri) => {
      if (!uri.startsWith(root.uri)) return;
      const file = new File(uri);
      if (file.exists) file.delete();
    },
  };
}

/**
 * Decodes a recorded file to click PCM. Uncompressed WAV (iOS) is parsed
 * directly; compressed recordings (Android) are played back once at zero volume
 * to harvest decoded frames. Returning null lets the caller explain why a sound
 * is unusable instead of storing silence.
 */
export function createExpoClickSampleCache(): ClickSampleCache {
  return new ClickSampleCache(async (sound) => {
    try {
      const file = new File(sound.uri);
      if (!file.exists) return null;

      const bytes = await file.bytes();
      try {
        return prepareClickSample(
          decodeWav(bytes),
          sound.trimStartMs,
          sound.trimEndMs,
        );
      } catch {
        const harvested = await harvestPcm(sound.uri, {
          createPlayer: (source) => {
            const player = loadExpoAudio().createAudioPlayer({ uri: source });
            return {
              get volume() {
                return player.volume;
              },
              set volume(value: number) {
                player.volume = value;
              },
              get isAudioSamplingSupported() {
                return player.isAudioSamplingSupported;
              },
              setAudioSamplingEnabled: (enabled) =>
                player.setAudioSamplingEnabled(enabled),
              addSampleListener: (listener) =>
                player.addListener("audioSampleUpdate", (sample) =>
                  listener(sample.channels.map((channel) => channel.frames)),
                ),
              play: () => player.play(),
              pause: () => player.pause(),
              remove: () => player.remove(),
            };
          },
          wait: (ms) =>
            new Promise((resolve) => {
              setTimeout(resolve, ms);
            }),
        });

        if (!harvested || harvested.length === 0) return null;
        return prepareClickSample(
          {
            pcm: harvested,
            sampleRate: 44100,
            channels: 1,
          },
          sound.trimStartMs,
          sound.trimEndMs,
        );
      }
    } catch {
      return null;
    }
  });
}
