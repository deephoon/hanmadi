import type { PitchListener, Subscription, TunerConfig } from './types';

export interface NativeTuner {
  prepare(): Promise<void>;
  start(config: TunerConfig): void;
  stop(): void;
  setReferenceFrequency(hz: number): void;
  addPitchListener(listener: PitchListener): Subscription;
}

