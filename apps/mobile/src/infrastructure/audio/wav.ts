/**
 * Minimal 16-bit PCM WAV codec.
 *
 * The metronome renders one measure of audio in JavaScript and hands the file
 * to a native player that owns looping. Only the canonical 44-byte header form
 * is produced; decoding accepts extra chunks because recorders on iOS write
 * their own metadata before `data`.
 */

export type WavAudio = {
  readonly pcm: Int16Array;
  readonly sampleRate: number;
  readonly channels: number;
};

export class WavFormatError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "WavFormatError";
  }
}

const HEADER_BYTES = 44;
const BYTES_PER_SAMPLE = 2;
const PCM_FORMAT = 1;

function writeAscii(view: DataView, offset: number, text: string): void {
  for (let index = 0; index < text.length; index += 1) {
    view.setUint8(offset + index, text.charCodeAt(index));
  }
}

function readAscii(view: DataView, offset: number, length: number): string {
  let text = "";
  for (let index = 0; index < length; index += 1) {
    text += String.fromCharCode(view.getUint8(offset + index));
  }
  return text;
}

export function encodeWav(
  pcm: Int16Array,
  sampleRate: number,
  channels = 1,
): Uint8Array {
  if (!Number.isFinite(sampleRate) || sampleRate <= 0) {
    throw new WavFormatError("Sample rate must be a positive number");
  }
  if (!Number.isInteger(channels) || channels < 1) {
    throw new WavFormatError("Channel count must be a positive integer");
  }

  const dataBytes = pcm.length * BYTES_PER_SAMPLE;
  const buffer = new ArrayBuffer(HEADER_BYTES + dataBytes);
  const view = new DataView(buffer);

  writeAscii(view, 0, "RIFF");
  view.setUint32(4, 36 + dataBytes, true);
  writeAscii(view, 8, "WAVE");

  writeAscii(view, 12, "fmt ");
  view.setUint32(16, 16, true);
  view.setUint16(20, PCM_FORMAT, true);
  view.setUint16(22, channels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * channels * BYTES_PER_SAMPLE, true);
  view.setUint16(32, channels * BYTES_PER_SAMPLE, true);
  view.setUint16(34, 8 * BYTES_PER_SAMPLE, true);

  writeAscii(view, 36, "data");
  view.setUint32(40, dataBytes, true);

  for (let index = 0; index < pcm.length; index += 1) {
    view.setInt16(
      HEADER_BYTES + index * BYTES_PER_SAMPLE,
      pcm[index] ?? 0,
      true,
    );
  }

  return new Uint8Array(buffer);
}

export function decodeWav(bytes: Uint8Array): WavAudio {
  if (bytes.byteLength < HEADER_BYTES) {
    throw new WavFormatError("File is too small to contain a WAV header");
  }

  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);

  if (readAscii(view, 0, 4) !== "RIFF" || readAscii(view, 8, 4) !== "WAVE") {
    throw new WavFormatError("File is not RIFF/WAVE");
  }

  let sampleRate = 0;
  let channels = 0;
  let bitsPerSample = 0;
  let dataOffset = -1;
  let dataBytes = 0;

  // Chunks after `WAVE` are walked instead of assumed so recorder metadata
  // (LIST, fact) between `fmt ` and `data` does not break decoding.
  let cursor = 12;
  while (cursor + 8 <= view.byteLength) {
    const id = readAscii(view, cursor, 4);
    const size = view.getUint32(cursor + 4, true);
    const body = cursor + 8;

    if (id === "fmt ") {
      const format = view.getUint16(body, true);
      if (format !== PCM_FORMAT) {
        throw new WavFormatError(
          `Only uncompressed PCM is supported, got format ${format}`,
        );
      }
      channels = view.getUint16(body + 2, true);
      sampleRate = view.getUint32(body + 4, true);
      bitsPerSample = view.getUint16(body + 14, true);
    } else if (id === "data") {
      dataOffset = body;
      dataBytes = Math.min(size, view.byteLength - body);
    }

    // Chunks are word aligned.
    cursor = body + size + (size % 2);
  }

  if (sampleRate === 0 || channels === 0) {
    throw new WavFormatError("WAV file has no fmt chunk");
  }
  if (bitsPerSample !== 16) {
    throw new WavFormatError(
      `Only 16-bit samples are supported, got ${bitsPerSample}`,
    );
  }
  if (dataOffset < 0) {
    throw new WavFormatError("WAV file has no data chunk");
  }

  const sampleCount = Math.floor(dataBytes / BYTES_PER_SAMPLE);
  const pcm = new Int16Array(sampleCount);
  for (let index = 0; index < sampleCount; index += 1) {
    pcm[index] = view.getInt16(dataOffset + index * BYTES_PER_SAMPLE, true);
  }

  return { pcm, sampleRate, channels };
}

/** Averages interleaved channels so rendering always works on mono input. */
export function toMono(audio: WavAudio): Int16Array {
  if (audio.channels === 1) return audio.pcm;

  const frames = Math.floor(audio.pcm.length / audio.channels);
  const mono = new Int16Array(frames);
  for (let frame = 0; frame < frames; frame += 1) {
    let sum = 0;
    for (let channel = 0; channel < audio.channels; channel += 1) {
      sum += audio.pcm[frame * audio.channels + channel] ?? 0;
    }
    mono[frame] = Math.round(sum / audio.channels);
  }
  return mono;
}
