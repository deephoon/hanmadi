import {
  AudioContractError,
  type BeatEvent,
  type MetronomeConfig,
} from "@hanmadi/audio-contracts";
import { beforeEach, describe, expect, it, vi } from "vitest";

import {
  ExpoAudioMetronome,
  type ClickTrackPlayer,
  type ExpoAudioMetronomeDependencies,
} from "./ExpoAudioMetronome";

const config: MetronomeConfig = {
  bpm: 120,
  numerator: 4,
  denominator: 4,
  subdivision: 1,
  accents: [1, 0, 0, 0],
  countMode: "click",
  soundId: "builtin.click",
};

class FakePlayer implements ClickTrackPlayer {
  loop = false;
  currentTime = 0;
  uri: string;
  playing = false;
  removed = false;
  readonly replacements: string[] = [];

  constructor(uri: string) {
    this.uri = uri;
  }

  play(): void {
    this.playing = true;
  }
  pause(): void {
    this.playing = false;
  }
  seekTo(seconds: number): void {
    this.currentTime = seconds;
  }
  replace(uri: string): void {
    this.uri = uri;
    this.replacements.push(uri);
  }
  remove(): void {
    this.removed = true;
  }
}

function player(harness: ReturnType<typeof createHarness>): FakePlayer {
  const first = harness.players[0];
  if (!first) throw new Error("no player was created");
  return first;
}

function createHarness(sample: Int16Array | null = null) {
  const players: FakePlayer[] = [];
  const written: { key: string; bytes: number }[] = [];
  const pruned: string[][] = [];
  let tick: (() => void) | null = null;
  let commit: (() => void) | null = null;

  const dependencies: ExpoAudioMetronomeDependencies = {
    activateSession: vi.fn(async () => undefined),
    writeTrack: (bytes, key) => {
      written.push({ key, bytes: bytes.byteLength });
      return `file:///tracks/${key}.wav`;
    },
    createPlayer: (uri) => {
      const player = new FakePlayer(uri);
      players.push(player);
      return player;
    },
    loadSample: () => sample,
    startPolling: (callback) => {
      tick = callback;
      return () => {
        tick = null;
      };
    },
    scheduleCommit: (callback) => {
      commit = callback;
      return () => {
        commit = null;
      };
    },
    pruneTracks: (keys) => {
      pruned.push([...keys]);
    },
    now: () => 1000,
  };

  const metronome = new ExpoAudioMetronome(dependencies);
  return {
    metronome,
    dependencies,
    players,
    written,
    pruned,
    advance: () => tick?.(),
    isPolling: () => tick !== null,
    commitTempo: () => {
      const pending = commit;
      commit = null;
      pending?.();
    },
    hasPendingCommit: () => commit !== null,
  };
}

describe("ExpoAudioMetronome", () => {
  let harness: ReturnType<typeof createHarness>;

  beforeEach(() => {
    harness = createHarness();
  });

  it("requires preparation before starting", () => {
    expect(() => harness.metronome.start(config)).toThrow(AudioContractError);
  });

  it("activates the audio session once prepared", async () => {
    await harness.metronome.prepare();

    expect(harness.dependencies.activateSession).toHaveBeenCalledTimes(1);
    await expect(harness.metronome.getPlaybackState()).resolves.toEqual({
      status: "ready",
    });
  });

  it("loops a rendered measure instead of scheduling clicks", async () => {
    await harness.metronome.prepare();
    harness.metronome.start(config);

    expect(harness.players).toHaveLength(1);
    expect(player(harness).loop).toBe(true);
    expect(player(harness).playing).toBe(true);
    expect(harness.written).toHaveLength(1);
  });

  it("renders the requested tempo instead of resampling a nearby one", async () => {
    await harness.metronome.prepare();
    harness.metronome.start(config);

    harness.metronome.updateBpm(132);
    harness.commitTempo();

    // The rendered measure must carry the tempo itself, because iOS resets a
    // looping player's rate to 1.0 and would otherwise play the original tempo.
    expect(harness.written.at(-1)?.key).toContain("-132-");
    expect(player(harness).replacements).toHaveLength(1);
    expect(player(harness).playing).toBe(true);
  });

  it("renders every tempo, including ones far from the first", async () => {
    await harness.metronome.prepare();
    harness.metronome.start(config);

    for (const bpm of [60, 90, 200]) {
      harness.metronome.updateBpm(bpm);
      harness.commitTempo();
      expect(harness.written.at(-1)?.key).toContain(`-${bpm}-`);
    }
  });

  it("collapses a held stepper into a single render", async () => {
    await harness.metronome.prepare();
    harness.metronome.start(config);
    const beforeHold = harness.written.length;

    harness.metronome.updateBpm(121);
    harness.metronome.updateBpm(122);
    harness.metronome.updateBpm(123);
    harness.commitTempo();

    expect(harness.written).toHaveLength(beforeHold + 1);
    expect(harness.written.at(-1)?.key).toContain("-123-");
  });

  it("applies a tempo change immediately while stopped", async () => {
    await harness.metronome.prepare();
    harness.metronome.start(config);
    harness.metronome.stop();

    harness.metronome.updateBpm(75);

    expect(harness.hasPendingCommit()).toBe(false);
    expect(harness.written.at(-1)?.key).toContain("-75-");
  });

  it("keeps only the most recent rendered measures", async () => {
    await harness.metronome.prepare();
    harness.metronome.start(config);

    for (let bpm = 60; bpm < 80; bpm += 1) {
      harness.metronome.updateBpm(bpm);
      harness.commitTempo();
    }

    expect(harness.pruned.at(-1)?.length).toBeLessThanOrEqual(8);
  });

  it("rejects an out-of-range tempo", async () => {
    await harness.metronome.prepare();
    harness.metronome.start(config);

    expect(() => harness.metronome.updateBpm(10)).toThrow(AudioContractError);
  });

  it("rejects pause before playback", async () => {
    await harness.metronome.prepare();

    expect(() => harness.metronome.pause()).toThrow(AudioContractError);
  });

  it("pauses and resumes without rebuilding the track", async () => {
    await harness.metronome.prepare();
    harness.metronome.start(config);

    harness.metronome.pause();
    expect(player(harness).playing).toBe(false);
    expect(harness.isPolling()).toBe(false);

    harness.metronome.resume();
    expect(player(harness).playing).toBe(true);
    expect(harness.written).toHaveLength(1);
  });

  it("rewinds to the measure start when stopped", async () => {
    await harness.metronome.prepare();
    harness.metronome.start(config);
    player(harness).currentTime = 1.2;

    harness.metronome.stop();

    expect(player(harness).currentTime).toBe(0);
    expect(player(harness).playing).toBe(false);
  });

  it("derives beat events from the player clock", async () => {
    await harness.metronome.prepare();
    harness.metronome.start(config);

    const events: BeatEvent[] = [];
    harness.metronome.addBeatListener((event) => events.push(event));

    player(harness).currentTime = 0.1;
    harness.advance();
    player(harness).currentTime = 0.6;
    harness.advance();
    player(harness).currentTime = 0.7;
    harness.advance();

    expect(events.map((event) => event.beatIndex)).toEqual([0, 1]);
    expect(events.map((event) => event.sequence)).toEqual([1, 2]);
  });

  it("stops beat telemetry after the listener is removed", async () => {
    await harness.metronome.prepare();
    harness.metronome.start(config);

    const events: BeatEvent[] = [];
    const subscription = harness.metronome.addBeatListener((event) =>
      events.push(event),
    );
    subscription.remove();

    player(harness).currentTime = 0.6;
    harness.advance();

    expect(events).toHaveLength(0);
  });

  it("renders the selected recorded sample", async () => {
    const recorded = new Int16Array(300).fill(15000);
    const withSample = createHarness(recorded);
    await withSample.metronome.prepare();

    withSample.metronome.start({ ...config, soundId: "recorded.42" });

    expect(withSample.written[0]?.key ?? "").toContain("recorded.42");
  });
});
