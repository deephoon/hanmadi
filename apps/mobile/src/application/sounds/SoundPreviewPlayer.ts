/**
 * Plays a stored sound once so the user can hear what they recorded before
 * choosing it. Kept as a port because the metronome engine owns its own
 * players and must not be disturbed by a preview.
 */
export interface SoundPreviewPlayer {
  play(uri: string, trimStartMs?: number): Promise<void>;
  stop(): Promise<void>;
}

export class NoopSoundPreviewPlayer implements SoundPreviewPlayer {
  async play(): Promise<void> {}
  async stop(): Promise<void> {}
}
