import type { MetronomeConfig } from "@hanmadi/audio-contracts";

export const CLICK_SAMPLE_RATE = 44100;

/** Frequencies chosen so the accent reads as "one" without a volume jump. */
const ACCENT_HZ = 1600;
const BEAT_HZ = 1000;
const SUBDIVISION_HZ = 1400;

const CLICK_SECONDS = 0.035;
const PEAK = 0.7;

export type ClickTrack = {
  readonly pcm: Int16Array;
  readonly sampleRate: number;
  /** Measure length in seconds; the caller loops on exactly this. */
  readonly durationSeconds: number;
  readonly beatOffsetsSeconds: readonly number[];
};

export type RenderClickTrackOptions = {
  readonly config: MetronomeConfig;
  /**
   * Optional mono 44.1kHz sample recorded by the user. When present it replaces
   * the synthesized burst; accents play it louder rather than at another pitch,
   * because a recorded voice cannot be retuned here.
   */
  readonly sample?: Int16Array | null;
};

function toAmplitude(value: number): number {
  const clamped = Math.max(-1, Math.min(1, value));
  return Math.round(clamped * 32767);
}

function mixInto(
  target: Int16Array,
  startSample: number,
  source: Int16Array,
  gain: number,
): void {
  const available = Math.min(source.length, target.length - startSample);
  for (let index = 0; index < available; index += 1) {
    const mixed =
      (target[startSample + index] ?? 0) + (source[index] ?? 0) * gain;
    target[startSample + index] = toAmplitude(mixed / 32767);
  }
}

function synthesizeClick(frequencyHz: number, gain: number): Int16Array {
  const length = Math.round(CLICK_SECONDS * CLICK_SAMPLE_RATE);
  const click = new Int16Array(length);
  for (let index = 0; index < length; index += 1) {
    const t = index / CLICK_SAMPLE_RATE;
    // Exponential decay keeps the transient short so fast tempos stay distinct.
    const envelope = Math.exp(-t * 90);
    click[index] = toAmplitude(
      Math.sin(2 * Math.PI * frequencyHz * t) * envelope * PEAK * gain,
    );
  }
  return click;
}

/**
 * Renders exactly one measure of clicks.
 *
 * The native player loops this buffer, so tempo accuracy comes from the audio
 * clock. No JavaScript timer participates in scheduling (ADR-002).
 */
export function renderClickTrack({
  config,
  sample = null,
}: RenderClickTrackOptions): ClickTrack {
  const { bpm, numerator, denominator, subdivision, accents } = config;

  // A beat is the note value named by the denominator; 6/8 still counts eighths
  // here because MetronomeConfig carries the pattern the caller decided on.
  const beatSeconds = (60 / bpm) * (4 / denominator);
  const durationSeconds = beatSeconds * numerator;
  const totalSamples = Math.round(durationSeconds * CLICK_SAMPLE_RATE);
  const pcm = new Int16Array(totalSamples);

  const beatOffsetsSeconds: number[] = [];

  for (let beatIndex = 0; beatIndex < numerator; beatIndex += 1) {
    for (let step = 0; step < subdivision; step += 1) {
      // `assertValidMetronomeConfig` requires one accent slot per subdivision,
      // so the pattern is indexed by position, not by beat.
      const isAccent = (accents[beatIndex * subdivision + step] ?? 0) > 0;
      const offsetSeconds =
        beatIndex * beatSeconds + (step * beatSeconds) / subdivision;
      const startSample = Math.round(offsetSeconds * CLICK_SAMPLE_RATE);
      if (startSample >= totalSamples) continue;

      const isDownbeat = step === 0;
      if (isDownbeat) beatOffsetsSeconds.push(offsetSeconds);

      const gain = isAccent ? 1 : isDownbeat ? 0.7 : 0.45;

      if (sample && sample.length > 0) {
        mixInto(pcm, startSample, sample, gain);
        continue;
      }

      const frequency = isAccent
        ? ACCENT_HZ
        : isDownbeat
          ? BEAT_HZ
          : SUBDIVISION_HZ;
      mixInto(pcm, startSample, synthesizeClick(frequency, 1), gain);
    }
  }

  return {
    pcm,
    sampleRate: CLICK_SAMPLE_RATE,
    durationSeconds,
    beatOffsetsSeconds,
  };
}
