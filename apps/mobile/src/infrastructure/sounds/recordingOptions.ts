/**
 * Two shapes are needed. `AudioRecorder`'s constructor wants options already
 * flattened for the running platform, while `prepareToRecordAsync` re-runs
 * `createRecordingOptions` internally and therefore needs the nested
 * `{ ios, android }` form — handing it the flattened object drops every
 * platform-specific key, which is how an earlier version ended up recording
 * compressed audio into a `.wav` file that could never be decoded.
 */

export type RecordingPlatform = "ios" | "android" | "web";

const IOS_RECORDING = {
  extension: ".wav",
  // IOSOutputFormat.LINEARPCM: the only format the WAV decoder can read.
  outputFormat: "lpcm",
  audioQuality: 96,
  linearPCMBitDepth: 16,
  linearPCMIsBigEndian: false,
  linearPCMIsFloat: false,
} as const;

const ANDROID_RECORDING = {
  extension: ".m4a",
  outputFormat: "mpeg4",
  audioEncoder: "aac",
} as const;

export function nestedRecordingOptions(
  platform: RecordingPlatform,
): Record<string, unknown> {
  const isIos = platform === "ios";
  return {
    extension: isIos ? ".wav" : ".m4a",
    sampleRate: 44100,
    numberOfChannels: 1,
    bitRate: isIos ? 705600 : 128000,
    isMeteringEnabled: false,
    ios: IOS_RECORDING,
    android: ANDROID_RECORDING,
  };
}

export function flatRecordingOptions(
  platform: RecordingPlatform,
): Record<string, unknown> {
  const { ios, android, ...common } = nestedRecordingOptions(platform);
  return {
    ...common,
    ...((platform === "ios" ? ios : android) as Record<string, unknown>),
  };
}
