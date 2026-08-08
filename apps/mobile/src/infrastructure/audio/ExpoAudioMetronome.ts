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
import {
  renderClickTrack,
  type ChantVoice,
  type ClickTrack,
} from "./renderClickTrack";

/**
 * Every tempo is rendered exactly. An earlier version rendered a nearby anchor
 * tempo and resampled with `setPlaybackRate`, but iOS resets the player rate to
 * 1.0 when a looped item restarts, so the metronome only ever played the anchor
 * tempo. Rendering the requested BPM removes that platform dependency.
 */
const TEMPO_COMMIT_MS = 200;

/** Rendered measures kept on disk; older ones are pruned. */
const TRACK_CACHE_SIZE = 8;

/**
 * expo-audio restarts a looping item from a `AVPlayerItemDidPlayToEndTime`
 * notification, which costs an audible gap at every loop point. The buffer
 * therefore holds several measures, and two players hand over to each other so
 * the gap never lands on a measure boundary.
 */
const MIN_BUFFER_SECONDS = 6;

/** Started this early so the platform's own start latency is absorbed. */
const HANDOFF_LEAD_MS = 60;

/** Rewinding the finished player is delayed until it has actually ended. */
const REWIND_DELAY_MS = 400;

/** Display refresh only. The audio clock, not this timer, drives playback. */
const BEAT_POLL_MS = 33;

export type ClickTrackPlayer = {
  loop: boolean;
  readonly currentTime: number;
  play(): void;
  pause(): void;
  seekTo(seconds: number): void;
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
  /**
   * Syllables to speak over the pattern. Left out when the player has not
   * recorded a chant, in which case only the clicks are heard.
   */
  loadVoices?(): readonly ChantVoice[];
  /** Injected so beat telemetry can be driven deterministically in tests. */
  startPolling(callback: () => void, intervalMs: number): () => void;
  /**
   * Runs a callback later. Used to coalesce tempo changes and to hand playback
   * over between buffers; it never schedules an individual click.
   */
  schedule(callback: () => void, delayMs: number): () => void;
  /** Drops rendered measures that are no longer reachable. */
  pruneTracks?(keysToKeep: readonly string[]): void;
  now(): number;
};

/** Identifies a set of syllables by where they fall and how long they run. */
function voiceKey(voices: readonly ChantVoice[]): string {
  if (voices.length === 0) return "novoice";
  return voices
    .map((voice) => `${voice.offsetBeats}:${voice.pcm.length}`)
    .join(",");
}

function trackKey(config: MetronomeConfig, measures: number): string {
  return [
    config.soundId,
    config.bpm,
    config.numerator,
    config.denominator,
    config.subdivision,
    config.accents.join(""),
    `x${measures}`,
  ].join("-");
}

function measuresPerBuffer(config: MetronomeConfig): number {
  const measureSeconds =
    (60 / config.bpm) * (4 / config.denominator) * config.numerator;
  return Math.max(1, Math.ceil(MIN_BUFFER_SECONDS / measureSeconds));
}

export class ExpoAudioMetronome implements NativeMetronome {
  private state: PlaybackState = { status: "unprepared" };
  private config: MetronomeConfig | undefined;
  private players: ClickTrackPlayer[] = [];
  private activeIndex = 0;
  private track: ClickTrack | undefined;
  private renderedKeys: string[] = [];
  private cancelCommit: (() => void) | undefined;
  private cancelHandoff: (() => void) | undefined;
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
    this.activePlayer()?.play();
    this.state = { status: "playing", bpm: config.bpm };
    this.scheduleHandoff();
    this.beginBeatPolling();
  }

  pause(): void {
    if (this.state.status !== "playing") {
      throw new AudioContractError(
        "invalid-state",
        "Metronome can pause only while playing",
      );
    }
    this.cancelHandoff?.();
    this.cancelHandoff = undefined;
    this.activePlayer()?.pause();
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
    this.activePlayer()?.play();
    this.state = { ...this.state, status: "playing" };
    this.scheduleHandoff();
    this.beginBeatPolling();
  }

  stop(): void {
    this.assertPrepared("stop");
    this.cancelPending();
    this.rewindAll();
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

    const next = { ...this.config, bpm };
    this.config = next;
    this.state = { ...this.state, bpm };

    if (this.state.status !== "playing") {
      // Nothing is audible yet, so render now and let the next start be instant.
      this.loadTrackFor(next);
      return;
    }

    // While playing, hold the swap briefly so a held stepper renders once.
    this.cancelCommit?.();
    this.cancelCommit = this.dependencies.schedule(() => {
      this.cancelCommit = undefined;
      if (!this.config) return;
      this.restartWith(this.config);
    }, TEMPO_COMMIT_MS);
  }

  updatePattern(config: MetronomeConfig): void {
    this.assertPrepared("update pattern");
    assertValidMetronomeConfig(config);

    this.config = { ...config, accents: [...config.accents] };
    if (this.state.status === "playing") {
      this.restartWith(this.config);
    } else {
      this.loadTrackFor(this.config);
    }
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

  /** Releases players. Callers own this because the engine outlives screens. */
  release(): void {
    this.cancelPending();
    this.endBeatPolling();
    for (const player of this.players) player.remove();
    this.players = [];
    this.state = { status: "unprepared" };
  }

  private activePlayer(): ClickTrackPlayer | undefined {
    return this.players[this.activeIndex];
  }

  private standbyPlayer(): ClickTrackPlayer | undefined {
    return this.players[1 - this.activeIndex];
  }

  private cancelPending(): void {
    this.cancelCommit?.();
    this.cancelCommit = undefined;
    this.cancelHandoff?.();
    this.cancelHandoff = undefined;
  }

  private rewindAll(): void {
    for (const player of this.players) {
      player.pause();
      player.seekTo(0);
    }
    this.activeIndex = 0;
  }

  private restartWith(config: MetronomeConfig): void {
    this.cancelHandoff?.();
    this.cancelHandoff = undefined;
    this.rewindAll();
    this.loadTrackFor(config);
    this.activePlayer()?.play();
    this.scheduleHandoff();
  }

  private loadTrackFor(config: MetronomeConfig): void {
    const measures = measuresPerBuffer(config);
    const sample = this.dependencies.loadSample(config.soundId);
    const voices = this.dependencies.loadVoices?.() ?? [];
    this.track = renderClickTrack({
      config,
      sample,
      measureCount: measures,
      voices,
    });

    const bytes = encodeWav(this.track.pcm, this.track.sampleRate);
    // Two patterns can share a config yet speak different words, so the cache
    // key has to account for what is being said.
    const key = `${trackKey(config, measures)}-${voiceKey(voices)}`;
    const uri = this.dependencies.writeTrack(bytes, key);

    this.renderedKeys = [
      key,
      ...this.renderedKeys.filter((existing) => existing !== key),
    ].slice(0, TRACK_CACHE_SIZE);
    this.dependencies.pruneTracks?.(this.renderedKeys);

    if (this.players.length === 0) {
      this.players = [
        this.dependencies.createPlayer(uri),
        this.dependencies.createPlayer(uri),
      ];
    } else {
      for (const player of this.players) player.replace(uri);
    }

    for (const player of this.players) {
      // Looping is deliberately off: the platform's loop restart is what caused
      // the audible gap this handover exists to avoid.
      player.loop = false;
    }
    this.activeIndex = 0;
    this.lastBeatIndex = null;
  }

  /**
   * Books the next buffer from the audio clock. Because the delay is derived
   * from `currentTime` on every cycle rather than from the previous timer, a
   * late timer costs one boundary instead of shifting every boundary after it.
   */
  private scheduleHandoff(): void {
    this.cancelHandoff?.();
    this.cancelHandoff = undefined;

    const track = this.track;
    const active = this.activePlayer();
    if (!track || !active) return;

    const remainingMs =
      (track.durationSeconds - active.currentTime) * 1000 - HANDOFF_LEAD_MS;

    this.cancelHandoff = this.dependencies.schedule(
      () => this.handoff(),
      Math.max(0, remainingMs),
    );
  }

  private handoff(): void {
    this.cancelHandoff = undefined;
    if (this.state.status !== "playing") return;

    const finishing = this.activePlayer();
    this.activeIndex = 1 - this.activeIndex;
    this.activePlayer()?.play();

    // The outgoing buffer is left to end on its own so its final click is never
    // clipped; it is only rewound afterwards, ready for the next handover.
    this.dependencies.schedule(() => {
      finishing?.pause();
      finishing?.seekTo(0);
    }, REWIND_DELAY_MS);

    this.scheduleHandoff();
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
    const player = this.activePlayer();
    const track = this.track;
    if (!player || !track || this.beatListeners.size === 0) return;

    const beatCount = track.beatOffsetsSeconds.length;
    if (beatCount === 0) return;

    const beatSeconds = track.measureSeconds / beatCount;
    const position = player.currentTime % track.measureSeconds;
    const beatIndex = Math.min(
      beatCount - 1,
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
