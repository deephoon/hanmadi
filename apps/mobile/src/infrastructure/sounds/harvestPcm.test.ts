import { describe, expect, it } from "vitest";

import {
  harvestPcm,
  type HarvestDependencies,
  type SamplingPlayer,
} from "./harvestPcm";

class FakeSamplingPlayer implements SamplingPlayer {
  volume = 1;
  playing = false;
  removed = false;
  private listener: ((channels: readonly number[][]) => void) | null = null;

  constructor(
    readonly isAudioSamplingSupported: boolean,
    private readonly frames: readonly number[][][],
  ) {}

  setAudioSamplingEnabled(): void {}

  addSampleListener(listener: (channels: readonly number[][]) => void) {
    this.listener = listener;
    return {
      remove: () => {
        this.listener = null;
      },
    };
  }

  play(): void {
    this.playing = true;
  }

  pause(): void {
    this.playing = false;
  }

  remove(): void {
    this.removed = true;
  }

  emitNext(index: number): void {
    const frame = this.frames[index];
    if (frame) this.listener?.(frame);
  }
}

function createDependencies(player: FakeSamplingPlayer, frameCount: number) {
  let waits = 0;
  const dependencies: HarvestDependencies = {
    createPlayer: () => player,
    wait: async () => {
      if (waits < frameCount) player.emitNext(waits);
      waits += 1;
    },
  };
  return dependencies;
}

describe("harvestPcm", () => {
  it("converts delivered frames to 16-bit mono", async () => {
    const player = new FakeSamplingPlayer(true, [[[0, 0.5, -0.5]], [[1, -1]]]);

    const pcm = await harvestPcm(
      "file:///take.m4a",
      createDependencies(player, 2),
    );

    expect(pcm).not.toBeNull();
    expect(Array.from(pcm ?? [])).toEqual([0, 16384, -16383, 32767, -32767]);
    expect(player.removed).toBe(true);
    expect(player.volume).toBe(0);
  });

  it("averages stereo frames", async () => {
    const player = new FakeSamplingPlayer(true, [
      [
        [1, 0],
        [0, 0],
      ],
    ]);

    const pcm = await harvestPcm(
      "file:///take.m4a",
      createDependencies(player, 1),
    );

    expect(Array.from(pcm ?? [])).toEqual([16384, 0]);
  });

  it("reports failure when the platform cannot sample", async () => {
    const player = new FakeSamplingPlayer(false, []);

    const pcm = await harvestPcm(
      "file:///take.m4a",
      createDependencies(player, 0),
    );

    expect(pcm).toBeNull();
    expect(player.removed).toBe(true);
  });

  it("gives up instead of hanging when no frames ever arrive", async () => {
    const player = new FakeSamplingPlayer(true, []);
    let waits = 0;

    const pcm = await harvestPcm("file:///take.m4a", {
      createPlayer: () => player,
      wait: async () => {
        waits += 1;
      },
    });

    expect(pcm).toBeNull();
    expect(waits).toBeLessThan(30);
    expect(player.removed).toBe(true);
  });
});
