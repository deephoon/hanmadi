import { CLICK_SAMPLE_RATE } from "./renderClickTrack";
import { toMono, type WavAudio } from "./wav";

/** Recorded clicks longer than this only smear the beat, so they are cut. */
export const MAX_CLICK_MS = 400;

const SILENCE_THRESHOLD = 900; // ~2.7% of full scale
const TARGET_PEAK = 26000; // ~ -2 dBFS, leaves room for accent gain

export function trimSilence(pcm: Int16Array): Int16Array {
  let start = 0;
  while (start < pcm.length && Math.abs(pcm[start] ?? 0) < SILENCE_THRESHOLD) {
    start += 1;
  }

  let end = pcm.length;
  while (end > start && Math.abs(pcm[end - 1] ?? 0) < SILENCE_THRESHOLD) {
    end -= 1;
  }

  return start >= end ? new Int16Array(0) : pcm.slice(start, end);
}

export function limitDuration(
  pcm: Int16Array,
  sampleRate: number,
  maxMs = MAX_CLICK_MS,
): Int16Array {
  const maxSamples = Math.round((maxMs / 1000) * sampleRate);
  if (pcm.length <= maxSamples) return pcm;

  const limited = pcm.slice(0, maxSamples);
  // Fade the last 5ms so the cut does not add its own click.
  const fadeSamples = Math.min(limited.length, Math.round(0.005 * sampleRate));
  for (let index = 0; index < fadeSamples; index += 1) {
    const position = limited.length - fadeSamples + index;
    const gain = 1 - index / fadeSamples;
    limited[position] = Math.round((limited[position] ?? 0) * gain);
  }
  return limited;
}

export function normalizePeak(pcm: Int16Array): Int16Array {
  let peak = 0;
  for (const value of pcm) peak = Math.max(peak, Math.abs(value));
  if (peak === 0) return pcm;

  const gain = TARGET_PEAK / peak;
  const normalized = new Int16Array(pcm.length);
  for (let index = 0; index < pcm.length; index += 1) {
    normalized[index] = Math.max(
      -32768,
      Math.min(32767, Math.round((pcm[index] ?? 0) * gain)),
    );
  }
  return normalized;
}

export function resample(
  pcm: Int16Array,
  fromRate: number,
  toRate: number,
): Int16Array {
  if (fromRate === toRate || pcm.length === 0) return pcm;

  const ratio = toRate / fromRate;
  const length = Math.max(1, Math.round(pcm.length * ratio));
  const resampled = new Int16Array(length);
  for (let index = 0; index < length; index += 1) {
    const source = index / ratio;
    const left = Math.floor(source);
    const right = Math.min(pcm.length - 1, left + 1);
    const weight = source - left;
    resampled[index] = Math.round(
      (pcm[left] ?? 0) * (1 - weight) + (pcm[right] ?? 0) * weight,
    );
  }
  return resampled;
}

/**
 * Turns a recorded file into a click the renderer can mix: mono, 44.1kHz,
 * silence trimmed, capped, and normalized so every sound is equally loud.
 */
export function prepareClickSample(
  audio: WavAudio,
  trimStartMs?: number,
  trimEndMs?: number,
): Int16Array {
  const mono = toMono(audio);

  let manuallyTrimmed = mono;
  if (trimStartMs !== undefined || trimEndMs !== undefined) {
    const startSample =
      trimStartMs !== undefined
        ? Math.floor((trimStartMs / 1000) * audio.sampleRate)
        : 0;
    const endSample =
      trimEndMs !== undefined
        ? Math.floor((trimEndMs / 1000) * audio.sampleRate)
        : mono.length;
    manuallyTrimmed = mono.slice(
      Math.max(0, startSample),
      Math.min(mono.length, endSample),
    );
  }

  const trimmed = trimSilence(manuallyTrimmed);
  const atClickRate = resample(trimmed, audio.sampleRate, CLICK_SAMPLE_RATE);
  const limited = limitDuration(atClickRate, CLICK_SAMPLE_RATE);
  return normalizePeak(limited);
}
