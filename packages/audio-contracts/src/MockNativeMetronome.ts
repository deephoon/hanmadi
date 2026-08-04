import type { NativeMetronome } from "./NativeMetronome";
import {
  AudioContractError,
  assertValidBpm,
  assertValidMetronomeConfig,
  type BeatEvent,
  type BeatListener,
  type InterruptionPhase,
  type MetronomeConfig,
  type PlaybackState,
  type Subscription,
  type SuspensionReason,
} from "./types";

export class MockNativeMetronome implements NativeMetronome {
  private state: PlaybackState = { status: "unprepared" };
  private config: MetronomeConfig | undefined;
  private readonly beatListeners = new Set<BeatListener>();

  async prepare(): Promise<void> {
    if (this.state.status === "unprepared" || this.state.status === "error") {
      this.state = { status: "ready" };
    }
  }

  start(config: MetronomeConfig): void {
    this.assertPrepared("start");
    assertValidMetronomeConfig(config);
    if (!["ready", "stopped"].includes(this.state.status)) {
      throw new AudioContractError(
        "invalid-state",
        "Metronome can start only when ready or stopped",
      );
    }

    this.config = { ...config, accents: [...config.accents] };
    this.state = { status: "playing", bpm: config.bpm };
  }

  pause(): void {
    if (this.state.status !== "playing") {
      throw new AudioContractError(
        "invalid-state",
        "Metronome can pause only while playing",
      );
    }
    this.state = this.withPhase({ status: "paused" });
  }

  resume(): void {
    if (this.state.status !== "paused" && this.state.status !== "suspended") {
      throw new AudioContractError(
        "invalid-state",
        "Metronome can resume only when paused or suspended",
      );
    }
    this.state = this.withPhase({ status: "playing" });
  }

  stop(): void {
    this.assertPrepared("stop");
    this.state = this.withPhase({ status: "stopped" });
  }

  updateBpm(bpm: number): void {
    this.assertPrepared("update BPM");
    assertValidBpm(bpm);
    if (!this.config) {
      throw new AudioContractError(
        "invalid-state",
        "Metronome pattern is not configured",
      );
    }
    this.config = { ...this.config, bpm };
    this.state = this.withPhase({ ...this.state, bpm });
  }

  updatePattern(config: MetronomeConfig): void {
    this.assertPrepared("update pattern");
    assertValidMetronomeConfig(config);
    this.config = { ...config, accents: [...config.accents] };
    this.state = this.withPhase({ ...this.state, bpm: config.bpm });
  }

  async getPlaybackState(): Promise<PlaybackState> {
    return { ...this.state };
  }

  addBeatListener(listener: BeatListener): Subscription {
    this.beatListeners.add(listener);
    let isRemoved = false;
    return {
      remove: () => {
        if (isRemoved) return;
        isRemoved = true;
        this.beatListeners.delete(listener);
      },
    };
  }

  emitBeat(event: BeatEvent): void {
    if (this.state.status !== "playing") {
      throw new AudioContractError(
        "invalid-state",
        "Beat telemetry requires playing state",
      );
    }
    if (!Number.isInteger(event.sequence) || event.sequence < 0) {
      throw new AudioContractError(
        "invalid-config",
        "Beat sequence must be a non-negative integer",
      );
    }
    this.state = { ...this.state, lastBeatSequence: event.sequence };
    for (const listener of this.beatListeners) listener({ ...event });
  }

  simulateAppBackground(): void {
    this.suspend("background");
  }

  simulateRouteChange(): void {
    this.suspend("route-change");
  }

  simulateInterruption(phase: InterruptionPhase): void {
    if (phase === "began") {
      this.suspend("interruption");
      return;
    }
    if (
      this.state.status === "suspended" &&
      this.state.suspensionReason === "interruption"
    ) {
      this.state = this.withPhase({ status: "paused" });
    }
  }

  private suspend(reason: SuspensionReason): void {
    if (this.state.status !== "playing") return;
    this.state = {
      ...this.state,
      status: "suspended",
      suspensionReason: reason,
    };
  }

  private assertPrepared(operation: string): void {
    if (this.state.status === "unprepared") {
      throw new AudioContractError(
        "not-prepared",
        `Metronome must be prepared before ${operation}`,
      );
    }
  }

  private withPhase(nextState: PlaybackState): PlaybackState {
    const bpm = nextState.bpm ?? this.state.bpm;
    const lastBeatSequence = this.state.lastBeatSequence;
    const stateWithBpm = bpm === undefined ? nextState : { ...nextState, bpm };
    return lastBeatSequence === undefined
      ? stateWithBpm
      : { ...stateWithBpm, lastBeatSequence };
  }
}
