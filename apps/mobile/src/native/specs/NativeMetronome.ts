import type { TurboModule } from "react-native";
import { TurboModuleRegistry } from "react-native";
import type {
  Double,
  EventEmitter,
  Int32,
} from "react-native/Libraries/Types/CodegenTypes";

export type NativeMetronomeConfig = {
  bpm: Double;
  numerator: Int32;
  denominator: Int32;
  subdivision: Int32;
  accents: readonly Double[];
  countMode: string;
  soundId: string;
};

export type NativePlaybackState = {
  status: string;
  bpm?: Double;
  lastBeatSequence?: Int32;
  suspensionReason?: string;
  errorCode?: string;
};

export type NativeBeatEvent = {
  sequence: Int32;
  beatIndex: Int32;
  subdivisionIndex: Int32;
  nativeTimestampSeconds: Double;
  samplePosition: Double;
};

export interface Spec extends TurboModule {
  readonly prepare: () => Promise<void>;
  readonly start: (config: NativeMetronomeConfig) => void;
  readonly pause: () => void;
  readonly resume: () => void;
  readonly stop: () => void;
  readonly updateBpm: (bpm: Double) => void;
  readonly updatePattern: (config: NativeMetronomeConfig) => void;
  readonly getPlaybackState: () => Promise<NativePlaybackState>;
  readonly onBeat: EventEmitter<NativeBeatEvent>;
}

export default TurboModuleRegistry.get<Spec>("HanmadiMetronome");
