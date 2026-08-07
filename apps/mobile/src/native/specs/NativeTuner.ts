import type { TurboModule } from "react-native";
import { TurboModuleRegistry } from "react-native";
import type {
  Double,
  EventEmitter,
} from "react-native/Libraries/Types/CodegenTypes";

export type NativeTunerConfig = {
  referenceA4Hz: Double;
  minimumFrequencyHz: Double;
  maximumFrequencyHz: Double;
};

export type NativePitchSample = {
  frequencyHz: Double;
  noteName: string;
  cents: Double;
  confidence: Double;
  inputLevel: Double;
  nativeTimestampSeconds: Double;
};

export interface Spec extends TurboModule {
  readonly prepare: () => Promise<void>;
  readonly start: (config: NativeTunerConfig) => void;
  readonly stop: () => void;
  readonly setReferenceFrequency: (hz: Double) => void;
  readonly onPitch: EventEmitter<NativePitchSample>;
}

export default TurboModuleRegistry.get<Spec>("HanmadiTuner");
