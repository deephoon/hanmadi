import type {
  NativeTuner,
  PitchListener,
  Subscription,
  TunerConfig,
} from "@hanmadi/audio-contracts";

import { NativeAudioUnavailableError } from "../../native/adapters/createNativeAudioAdapters";

/**
 * Pitch detection needs a native microphone tap, which the device engine cannot
 * provide. The tuner therefore reports unavailability instead of pretending to
 * listen — `ARCHITECTURE.md` forbids a silent mock fallback.
 */
export class UnavailableNativeTuner implements NativeTuner {
  async prepare(): Promise<void> {
    throw new NativeAudioUnavailableError("tuner");
  }

  start(_config: TunerConfig): void {
    throw new NativeAudioUnavailableError("tuner");
  }

  stop(): void {}

  setReferenceFrequency(_hz: number): void {}

  addPitchListener(_listener: PitchListener): Subscription {
    return { remove: () => {} };
  }
}
