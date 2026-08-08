import {
  AudioContractError,
  assertValidBpm,
  assertValidMetronomeConfig,
  type BeatEvent,
  type BeatListener,
  type MetronomeConfig,
  type NativeMetronome,
  type PlaybackState,
  type Subscription,
} from "@hanmadi/audio-contracts";

import { encodeWav } from "./wav";
import { renderClickTrack, type ClickTrack } from "./renderClickTrack";

/**
 * Tempo is reached by rendering a measure at a nearby anchor and letting the
 * player resample it. Re-rendering on every BPM step would restart the loop and
 * throw away phase, which ADR-002 forbids for tempo changes.
 */
const ANCHOR_BPMS: readonly number[] = [60, 80, 120, 160, 200, 260];
const MIN_RATE = 0.75;
const MAX_RATE = 1.5;

/** Display refresh only. The audio clock, not this timer, drives playback. */
const BEAT_POLL_MS = 33;

export type ClickTrackPlayer = {
  loop: boolean;
  readonly currentTime: number;
  play(): void;
  pause(): void;
  seekTo(seconds: number): void;
  setPlaybackRate(rate: number): void;
  replace(uri: string): void;
  remove(): void;
};

export type ExpoAudioMetronomeDependencies = {
  /** Configures the audio session so clicks are audible in silent mode. */
  activateSession(): Promise<void>;
  /** Persists a rendered measure and returns its playable URI. */
  writeTrack(bytes: Uint8Array, key: string): string;
  createPlayer(uri: string): ClickTrackPlayer;
  /** Resolves a recorded click sample; built-in sounds return null. */
  loadSample(soundId: string): Int16Array | null;
  /** Injected so beat telemetry can be driven deterministically in tests. */
  startPolling(callback: () => void, intervalMs: number): () => void;
  now(): number;
};

const DEFAULT_ANCHOR_BPM = 120;

function chooseAnchorBpm(bpm: number): number {
  let anchor = DEFAULT_ANCHOR_BPM;
  let bestDistance = Number.POSITIVE_INFINITY;
  for (const candidate of ANCHOR_BPMS) {
    const distance = Math.abs(Math.log(bpm / candidate));
    if (distance < bestDistance) {
      bestDistance = distance;
      anchor = candidate;
    }
  }
  return anchor;
}

export class ExpoAudioMetronome implements NativeMetronome {
  private state: PlaybackState = { status: "unprepared" };
  private config: MetronomeConfig | undefined;
  private player: ClickTrackPlayer | undefined;
  private track: ClickTrack | undefined;
  private anchorBpm = DEFAULT_ANCHOR_BPM;
  private rate = 1;
  private sequence = 0;
  private lastBeatIndex: number | null = null;
  private stopPolling: (() => void) | undefined;
  private readonly beatListeners = new Set<BeatListener>();

  constructor(private readonly dependencies: ExpoAudioMetronomeDependencies) {}

  async prepare(): Promise<void> {
    if (this.state.status !== "unprepared" && this.state.status !== "error") {
      return;
    }
    await this.dependencies.activateSession();
    this.state = { status: "ready" };
  }

  start(config: MetronomeConfig): void {
    this.assertPrepared("start");
    assertValidMetronomeConfig(config);
    if (this.state.status !== "ready" && this.state.status !== "stopped") {
      throw new AudioContractError(
        "invalid-state",
        "Metronome can start only when ready or stopped",
      );
    }

    this.config = { ...config, accents: [...config.accents] };
    this.loadTrackFor(this.config);
    this.player?.play();
    this.state = { status: "playing", bpm: config.bpm };
    this.beginBeatPolling();
  }

  pause(): void {
    if (this.state.status !== "playing") {
      throw new AudioContractError(
        "invalid-state",
        "Metronome can pause only while playing",
      );
    }
    this.player?.pause();
    this.endBeatPolling();
    this.state = { ...this.state, status: "paused" };
  }

  resume(): void {
    if (this.state.status !== "paused" && this.state.status !== "suspended") {
      throw new AudioContractError(
        "invalid-state",
        "Metronome can resume only when paused or suspended",
      );
    }
    this.player?.play();
    this.state = { ...this.state, status: "playing" };
    this.beginBeatPolling();
  }

  stop(): void {
    this.assertPrepared("stop");
    this.player?.pause();
    this.player?.seekTo(0);
    this.endBeatPolling();
    this.lastBeatIndex = null;
    this.state = { ...this.state, status: "stopped" };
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
    const rate = bpm / this.anchorBpm;

    if (rate >= MIN_RATE && rate <= MAX_RATE) {
      // Resampling keeps the loop running, so the measure phase is preserved.
      this.rate = rate;
      this.player?.setPlaybackRate(rate);
    } else {
      this.loadTrackFor(this.config);
      if (this.state.status === "playing") this.player?.play();
    }

    this.state = { ...this.state, bpm };
  }

  updatePattern(config: MetronomeConfig): void {
    this.assertPrepared("update pattern");
    assertValidMetronomeConfig(config);

    this.config = { ...config, accents: [...config.accents] };
    this.loadTrackFor(this.config);
    if (this.state.status === "playing") this.player?.play();
    this.state = { ...this.state, bpm: config.bpm };
  }

  async getPlaybackState(): Promise<PlaybackState> {
    return this.state;
  }

  addBeatListener(listener: BeatListener): Subscription {
    this.beatListeners.add(listener);
    return {
      remove: () => {
        this.beatListeners.delete(listener);
      },
    };
  }

  /** Releases the player. Callers own this because the engine outlives screens. */
  release(): void {
    this.endBeatPolling();
    this.player?.remove();
    this.player = undefined;
    this.state = { status: "unprepared" };
  }

  private loadTrackFor(config: MetronomeConfig): void {
    this.anchorBpm = chooseAnchorBpm(config.bpm);
    this.rate = config.bpm / this.anchorBpm;

    const sample = this.dependencies.loadSample(config.soundId);
    this.track = renderClickTrack({
      config: { ...config, bpm: this.anchorBpm },
      sample,
    });

    const bytes = encodeWav(this.track.pcm, this.track.sampleRate);
    const key = `${config.soundId}-${this.anchorBpm}-${config.numerator}-${config.denominator}-${config.subdivision}-${config.accents.join("")}`;
    const uri = this.dependencies.writeTrack(bytes, key);

    if (!this.player) {
      this.player = this.dependencies.createPlayer(uri);
    } else {
      this.player.replace(uri);
    }
    this.player.loop = true;
    this.player.setPlaybackRate(this.rate);
  }

  private beginBeatPolling(): void {
    if (this.stopPolling) return;
    this.stopPolling = this.dependencies.startPolling(
      () => this.emitBeatFromClock(),
      BEAT_POLL_MS,
    );
  }

  private endBeatPolling(): void {
    this.stopPolling?.();
    this.stopPolling = undefined;
  }

  private emitBeatFromClock(): void {
    const player = this.player;
    const track = this.track;
    if (!player || !track || this.beatListeners.size === 0) return;

    const beatSeconds = track.durationSeconds / track.beatOffsetsSeconds.length;
    const position = player.currentTime % track.durationSeconds;
    const beatIndex = Math.min(
      track.beatOffsetsSeconds.length - 1,
      Math.max(0, Math.floor(position / beatSeconds)),
    );
    if (beatIndex === this.lastBeatIndex) return;

    this.lastBeatIndex = beatIndex;
    this.sequence += 1;
    const event: BeatEvent = {
      sequence: this.sequence,
      beatIndex,
      subdivisionIndex: 0,
      nativeTimestampSeconds: this.dependencies.now() / 1000,
      samplePosition: Math.round(position * track.sampleRate),
    };
    this.state = { ...this.state, lastBeatSequence: this.sequence };
    for (const listener of this.beatListeners) listener(event);
  }

  private assertPrepared(action: string): void {
    if (this.state.status === "unprepared") {
      throw new AudioContractError(
        "invalid-state",
        `Metronome must be prepared before ${action}`,
      );
    }
  }
}
