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
  rate = 1;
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
  setPlaybackRate(rate: number): void {
    this.rate = rate;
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
  let tick: (() => void) | null = null;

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
    now: () => 1000,
  };

  const metronome = new ExpoAudioMetronome(dependencies);
  return {
    metronome,
    dependencies,
    players,
    written,
    advance: () => tick?.(),
    isPolling: () => tick !== null,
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

  it("changes tempo by resampling so the loop is never restarted", async () => {
    await harness.metronome.prepare();
    harness.metronome.start(config);

    harness.metronome.updateBpm(132);

    // 132 against the 120 anchor stays inside the resampling window.
    expect(player(harness).rate).toBeCloseTo(1.1, 5);
    expect(player(harness).replacements).toHaveLength(0);
  });

  it("re-renders when the tempo leaves the resampling window", async () => {
    await harness.metronome.prepare();
    harness.metronome.start(config);

    harness.metronome.updateBpm(60);

    expect(player(harness).replacements).toHaveLength(1);
    expect(player(harness).rate).toBeCloseTo(1, 5);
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
