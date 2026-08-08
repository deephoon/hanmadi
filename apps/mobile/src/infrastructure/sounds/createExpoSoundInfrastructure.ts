import { Directory, File, Paths } from "expo-file-system";
import { Platform } from "react-native";

import type {
  AudioRecordingGateway,
  RecordedAudio,
} from "../../application/sounds/AudioRecordingGateway";
import { RecordingError } from "../../application/sounds/AudioRecordingGateway";
import type { ClickSoundFileStore } from "../../application/sounds/createSoundLibrary";
import { prepareClickSample } from "../audio/sampleProcessing";
import { decodeWav } from "../audio/wav";
import { ClickSampleCache } from "./ClickSampleCache";
import { harvestPcm } from "./harvestPcm";

/**
 * Recording format is platform-dictated: iOS captures linear PCM that the WAV
 * decoder reads directly, while Android's recorder only writes compressed
 * containers and needs the sampling fallback.
 *
 * `AudioRecorder` expects options already flattened for the running platform —
 * the same shape `createRecordingOptions` produces inside expo-audio. Passing
 * the nested `{ ios, android }` form leaves the platform block unread, which is
 * how an earlier version silently recorded compressed audio on iOS.
 */
function recordingOptions(): Record<string, unknown> {
  const common = {
    extension: Platform.OS === "ios" ? ".wav" : ".m4a",
    sampleRate: 44100,
    numberOfChannels: 1,
    bitRate: Platform.OS === "ios" ? 705600 : 128000,
    isMeteringEnabled: false,
  };

  if (Platform.OS === "ios") {
    return {
      ...common,
      // IOSOutputFormat.LINEARPCM
      outputFormat: "lpcm",
      audioQuality: 96,
      linearPCMBitDepth: 16,
      linearPCMIsBigEndian: false,
      linearPCMIsFloat: false,
    };
  }

  return { ...common, outputFormat: "mpeg4", audioEncoder: "aac" };
}

function loadExpoAudio(): typeof import("expo-audio") {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  return require("expo-audio") as typeof import("expo-audio");
}

function soundDirectory(): Directory {
  return new Directory(Paths.document, "hanmadi", "sounds");
}

/** The slice of `AudioRecorder` this gateway drives. */
type Recorder = {
  prepareToRecordAsync(options?: unknown): Promise<void>;
  record(): void;
  stop(): Promise<void>;
  readonly uri: string | null;
};

export class ExpoAudioRecordingGateway implements AudioRecordingGateway {
  private recorder: Recorder | null = null;
  private startedAt = 0;

  async start(): Promise<void> {
    const audio = loadExpoAudio();
    const options = recordingOptions();
    const recorder = new audio.AudioModule.AudioRecorder(
      options as never,
    ) as unknown as Recorder;
    await recorder.prepareToRecordAsync(options);
    recorder.record();
    this.recorder = recorder;
    this.startedAt = Date.now();
  }

  async stop(): Promise<RecordedAudio> {
    const recorder = this.recorder;
    if (!recorder) {
      throw new RecordingError("failed", "녹음이 시작되지 않았습니다.");
    }

    await recorder.stop();
    this.recorder = null;

    const uri = recorder.uri;
    if (!uri) {
      throw new RecordingError("failed", "녹음 파일을 만들지 못했습니다.");
    }

    return { uri, durationMs: Date.now() - this.startedAt };
  }

  async cancel(): Promise<void> {
    const recorder = this.recorder;
    this.recorder = null;
    if (!recorder) return;
    try {
      await recorder.stop();
    } catch {
      // A recorder that never started has nothing to release.
    }
  }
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
  return new ClickSampleCache(async (uri) => {
    try {
      const file = new File(uri);
      if (!file.exists) return null;

      const bytes = await file.bytes();
      try {
        return prepareClickSample(decodeWav(bytes));
      } catch {
        const harvested = await harvestPcm(uri, {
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
        return prepareClickSample({
          pcm: harvested,
          sampleRate: 44100,
          channels: 1,
        });
      }
    } catch {
      return null;
    }
  });
}
