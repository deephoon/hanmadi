import type { ChantVoice } from "./renderClickTrack";

/**
 * Holds the syllables the engine should speak over the current pattern.
 *
 * The engine renders from a `MetronomeConfig`, which carries a meter and a
 * tempo but no notes, so it cannot work out which words belong where. The
 * screen that knows the measure puts them here, the same way decoded click
 * samples are handed over through `ClickSampleCache`.
 */
export class ChantVoiceStore {
  private voices: readonly ChantVoice[] = [];

  set(voices: readonly ChantVoice[]): void {
    this.voices = voices;
  }

  clear(): void {
    this.voices = [];
  }

  current(): readonly ChantVoice[] {
    return this.voices;
  }
}
