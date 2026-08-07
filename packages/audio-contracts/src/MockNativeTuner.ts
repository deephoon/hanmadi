import type { NativeTuner } from "./NativeTuner";
import {
  AudioContractError,
  assertValidReferenceFrequency,
  assertValidTunerConfig,
  type InterruptionPhase,
  type PitchListener,
  type PitchSample,
  type Subscription,
  type TunerAnalysisState,
  type TunerConfig,
} from "./types";

export class MockNativeTuner implements NativeTuner {
  private state: TunerAnalysisState = { status: "unprepared" };
  private config: TunerConfig | undefined;
  private readonly pitchListeners = new Set<PitchListener>();

  async prepare(): Promise<void> {
    if (this.state.status === "unprepared" || this.state.status === "error") {
      this.state = { status: "ready" };
    }
  }

  start(config: TunerConfig): void {
    if (this.state.status === "unprepared") {
      throw new AudioContractError(
        "not-prepared",
        "Tuner must be prepared before start",
      );
    }
    if (this.state.status !== "ready" && this.state.status !== "stopped") {
      throw new AudioContractError(
        "invalid-state",
        "Tuner can start only when ready or stopped",
      );
    }
    assertValidTunerConfig(config);
    this.config = { ...config };
    this.state = { status: "listening-no-input" };
  }

  stop(): void {
    if (this.state.status === "unprepared") {
      throw new AudioContractError(
        "not-prepared",
        "Tuner must be prepared before stop",
      );
    }
    this.state = { status: "stopped" };
  }

  setReferenceFrequency(hz: number): void {
    if (this.state.status === "unprepared") {
      throw new AudioContractError(
        "not-prepared",
        "Tuner must be prepared before setting reference frequency",
      );
    }
    assertValidReferenceFrequency(hz);
    if (this.config) this.config = { ...this.config, referenceA4Hz: hz };
  }

  addPitchListener(listener: PitchListener): Subscription {
    this.pitchListeners.add(listener);
    let isRemoved = false;
    return {
      remove: () => {
        if (isRemoved) return;
        isRemoved = true;
        this.pitchListeners.delete(listener);
      },
    };
  }

  emitPitch(sample: PitchSample): void {
    if (
      this.state.status !== "listening-no-input" &&
      this.state.status !== "listening-unstable" &&
      this.state.status !== "listening-stable"
    ) {
      throw new AudioContractError(
        "invalid-state",
        "Pitch samples require a listening tuner",
      );
    }
    this.state = {
      status:
        sample.confidence >= 0.8 ? "listening-stable" : "listening-unstable",
      sample: { ...sample },
    };
    for (const listener of this.pitchListeners) listener({ ...sample });
  }

  simulateInterruption(phase: InterruptionPhase): void {
    if (phase === "began") {
      if (this.state.status.startsWith("listening"))
        this.state = { status: "interrupted" };
      return;
    }
    if (this.state.status === "interrupted")
      this.state = { status: "listening-no-input" };
  }

  getAnalysisState(): TunerAnalysisState {
    if ("sample" in this.state)
      return { ...this.state, sample: { ...this.state.sample } };
    return { ...this.state };
  }
}
