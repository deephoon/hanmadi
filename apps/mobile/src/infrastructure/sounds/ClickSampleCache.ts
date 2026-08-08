import type { ClickSampleStore } from "../../application/sounds/createSoundLibrary";
import type { ClickSampleSource } from "../audio/createExpoAudioMetronome";

export type SampleDecoder = (uri: string) => Promise<Int16Array | null>;

/**
 * Holds decoded click samples in memory. The engine reads them synchronously
 * while rendering, so decoding has to happen before playback starts.
 */
export class ClickSampleCache implements ClickSampleStore, ClickSampleSource {
  private readonly samples = new Map<string, Int16Array>();

  constructor(private readonly decode: SampleDecoder) {}

  async load(soundId: string, uri: string): Promise<boolean> {
    if (this.samples.has(soundId)) return true;

    const decoded = await this.decode(uri);
    if (!decoded || decoded.length === 0) return false;

    this.samples.set(soundId, decoded);
    return true;
  }

  forget(soundId: string): void {
    this.samples.delete(soundId);
  }

  loadSample(soundId: string): Int16Array | null {
    return this.samples.get(soundId) ?? null;
  }
}
