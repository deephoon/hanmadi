import { AudioContractError } from "@hanmadi/audio-contracts";

import {
  NativeAudioUnavailableError,
  type AudioEngine,
} from "../native/adapters/createNativeAudioAdapters";

/**
 * Engine errors are written for developers. Screens must not show them raw, so
 * every audio failure is mapped to product copy here instead of in each screen.
 */
export const AUDIO_UNAVAILABLE_MESSAGE =
  "이 빌드에는 오디오 엔진이 없습니다. 소리 없이 화면만 사용할 수 있습니다.";

export const TUNER_UNAVAILABLE_MESSAGE =
  "튜너는 네이티브 오디오 빌드에서만 동작합니다.";

/** One-line notice describing which engine is producing sound, if any. */
export function engineNotice(engine: AudioEngine): string | null {
  if (engine === "mock") {
    return "미리보기 모드입니다. 실제 소리는 재생되지 않습니다.";
  }
  if (engine === "device") {
    return "내장 오디오 엔진으로 재생합니다. 몇 초에 한 번 버퍼가 교대되는 지점에서 아주 작은 오차가 남을 수 있습니다.";
  }
  return null;
}

export function toUserAudioMessage(cause: unknown, fallback: string): string {
  if (cause instanceof NativeAudioUnavailableError) {
    return cause.moduleName === "tuner"
      ? TUNER_UNAVAILABLE_MESSAGE
      : AUDIO_UNAVAILABLE_MESSAGE;
  }
  if (cause instanceof AudioContractError) {
    return cause.code === "invalid-config"
      ? "설정한 박자나 템포를 재생할 수 없습니다."
      : fallback;
  }
  return fallback;
}
