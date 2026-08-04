import type {
  BeatListener,
  MetronomeConfig,
  PlaybackState,
  Subscription
} from './types';

export interface NativeMetronome {
  prepare(): Promise<void>;
  start(config: MetronomeConfig): void;
  pause(): void;
  resume(): void;
  stop(): void;
  updateBpm(bpm: number): void;
  updatePattern(config: MetronomeConfig): void;
  getPlaybackState(): Promise<PlaybackState>;
  addBeatListener(listener: BeatListener): Subscription;
}

