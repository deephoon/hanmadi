/**
 * Android cannot record uncompressed audio, so a recorded file cannot be parsed
 * by the WAV decoder. The compressed file is instead played once at zero volume
 * while the platform hands us decoded frames, which is the only way to obtain
 * PCM without a native module.
 */

export type SamplingPlayer = {
  volume: number;
  readonly isAudioSamplingSupported: boolean;
  setAudioSamplingEnabled(enabled: boolean): void;
  addSampleListener(listener: (channels: readonly number[][]) => void): {
    remove(): void;
  };
  play(): void;
  pause(): void;
  remove(): void;
};

export type HarvestDependencies = {
  createPlayer(uri: string): SamplingPlayer;
  /** Resolves after the given delay; injected so tests stay deterministic. */
  wait(ms: number): Promise<void>;
};

/** Recordings longer than this are cut; a click never needs more. */
const MAX_HARVEST_MS = 3000;
const POLL_MS = 100;

function toInt16Mono(chunks: readonly number[][]): Int16Array {
  const total = chunks.reduce((sum, chunk) => sum + chunk.length, 0);
  const pcm = new Int16Array(total);

  let offset = 0;
  for (const chunk of chunks) {
    for (const value of chunk) {
      // Frames arrive as floats in [-1, 1].
      const clamped = Math.max(-1, Math.min(1, value));
      pcm[offset] = Math.round(clamped * 32767);
      offset += 1;
    }
  }
  return pcm;
}

export async function harvestPcm(
  uri: string,
  dependencies: HarvestDependencies,
): Promise<Int16Array | null> {
  const player = dependencies.createPlayer(uri);

  if (!player.isAudioSamplingSupported) {
    player.remove();
    return null;
  }

  const chunks: number[][] = [];
  player.volume = 0;
  player.setAudioSamplingEnabled(true);

  const subscription = player.addSampleListener((channels) => {
    const first = channels[0];
    if (!first || first.length === 0) return;

    if (channels.length === 1) {
      chunks.push([...first]);
      return;
    }

    // Average the channels so the renderer always gets mono.
    const mixed = first.map((value, index) => {
      let sum = value;
      for (let channel = 1; channel < channels.length; channel += 1) {
        sum += channels[channel]?.[index] ?? 0;
      }
      return sum / channels.length;
    });
    chunks.push(mixed);
  });

  try {
    player.play();

    let elapsed = 0;
    let silentPolls = 0;
    while (elapsed < MAX_HARVEST_MS) {
      await dependencies.wait(POLL_MS);
      elapsed += POLL_MS;

      if (chunks.length === 0) {
        silentPolls += 1;
        // Nothing arrived in the first second: sampling is not delivering.
        if (silentPolls >= 10) break;
        continue;
      }

      const lastCount = chunks.length;
      await dependencies.wait(POLL_MS);
      elapsed += POLL_MS;
      if (chunks.length === lastCount) break; // playback finished
    }
  } finally {
    subscription.remove();
    player.pause();
    player.remove();
  }

  if (chunks.length === 0) return null;
  return toInt16Mono(chunks);
}
