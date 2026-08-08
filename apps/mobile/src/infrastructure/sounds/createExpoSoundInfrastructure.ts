import { Directory, File, Paths } from "expo-file-system";

import type {
  AudioRecordingGateway,
  RecordedAudio,
} from "../../application/sounds/AudioRecordingGateway";
import { RecordingError } from "../../application/sounds/AudioRecordingGateway";
import type { ClickSoundFileStore } from "../../application/sounds/createSoundLibrary";
import { prepareClickSample } from "../audio/sampleProcessing";
import { decodeWav } from "../audio/wav";
import { ClickSampleCache } from "./ClickSampleCache";

/**
 * Recording format is platform-dictated: iOS can capture linear PCM that the
 * WAV decoder reads directly, while Android's recorder only writes compressed
 * containers. Decoding failures are reported instead of silently dropping the
 * sound, so the screen can say the recording is unusable.
 */
function recordingOptions(): Record<string, unknown> {
  return {
    extension: ".wav",
    sampleRate: 44100,
    numberOfChannels: 1,
    bitRate: 705600,
    android: {
      extension: ".m4a",
      outputFormat: "mpeg4",
      audioEncoder: "aac",
    },
    ios: {
      extension: ".wav",
      // IOSOutputFormat.LINEARPCM
      outputFormat: "lpcm",
      audioQuality: 96,
      linearPCMBitDepth: 16,
      linearPCMIsBigEndian: false,
      linearPCMIsFloat: false,
    },
  };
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
    const recorder = new audio.AudioModule.AudioRecorder(
      recordingOptions() as never,
    ) as unknown as Recorder;
    await recorder.prepareToRecordAsync();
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
 * Decodes a recorded file to click PCM. Only uncompressed WAV can be decoded in
 * JavaScript; compressed recordings return null so the caller can explain why
 * the sound is unusable rather than playing silence.
 */
export function createExpoClickSampleCache(): ClickSampleCache {
  return new ClickSampleCache(async (uri) => {
    try {
      const file = new File(uri);
      if (!file.exists) return null;
      const bytes = await file.bytes();
      return prepareClickSample(decodeWav(bytes));
    } catch {
      return null;
    }
  });
}
