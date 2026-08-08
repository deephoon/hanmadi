import { Directory, File, Paths } from "expo-file-system";

import {
  ExpoAudioMetronome,
  type ClickTrackPlayer,
} from "./ExpoAudioMetronome";
import type { ChantVoice } from "./renderClickTrack";

export type ClickSampleSource = {
  /** Returns mono 44.1kHz PCM for a recorded sound, or null for built-ins. */
  loadSample(soundId: string): Int16Array | null;
};

export type ChantVoiceSource = {
  /** Syllables to speak over the pattern; empty when none were recorded. */
  current(): readonly ChantVoice[];
};

const NO_SAMPLES: ClickSampleSource = { loadSample: () => null };
const NO_VOICES: ChantVoiceSource = { current: () => [] };

/**
 * `expo-audio` touches its native module at import time, which fails in the
 * jest environment where screens are rendered without a native runtime. Loading
 * it on first use keeps the composition root importable in tests.
 */
function loadExpoAudio(): typeof import("expo-audio") {
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  return require("expo-audio") as typeof import("expo-audio");
}

function trackDirectory(): Directory {
  return new Directory(Paths.cache, "hanmadi", "metronome");
}

export function createExpoAudioMetronome(
  samples: ClickSampleSource = NO_SAMPLES,
  voices: ChantVoiceSource = NO_VOICES,
): ExpoAudioMetronome {
  return new ExpoAudioMetronome({
    activateSession: async () => {
      await loadExpoAudio().setAudioModeAsync({
        playsInSilentMode: true,
        shouldPlayInBackground: false,
        interruptionMode: "mixWithOthers",
      });
    },

    writeTrack: (bytes, key) => {
      const directory = trackDirectory();
      directory.create({ intermediates: true, idempotent: true });

      const file = new File(directory, `${key}.wav`);
      if (file.exists) file.delete();
      file.create();
      file.write(bytes);
      return file.uri;
    },

    pruneTracks: (keysToKeep) => {
      const directory = trackDirectory();
      if (!directory.exists) return;

      const keep = new Set(keysToKeep.map((key) => `${key}.wav`));
      for (const entry of directory.list()) {
        if (entry instanceof File && !keep.has(entry.name)) entry.delete();
      }
    },

    createPlayer: (uri): ClickTrackPlayer => {
      const player = loadExpoAudio().createAudioPlayer({ uri });
      return {
        get loop() {
          return player.loop;
        },
        set loop(value: boolean) {
          player.loop = value;
        },
        get currentTime() {
          return player.currentTime;
        },
        play: () => player.play(),
        pause: () => player.pause(),
        seekTo: (seconds) => {
          void player.seekTo(seconds);
        },
        replace: (nextUri) => player.replace({ uri: nextUri }),
        remove: () => player.remove(),
      };
    },

    loadSample: (soundId) => samples.loadSample(soundId),

    loadVoices: () => voices.current(),

    // Display-only polling. Audio scheduling stays inside the player (ADR-002).
    startPolling: (callback, intervalMs) => {
      const handle = setInterval(callback, intervalMs);
      return () => clearInterval(handle);
    },

    // Postpones a file swap or a buffer handover; it never schedules a click.
    schedule: (callback, delayMs) => {
      const handle = setTimeout(callback, delayMs);
      return () => clearTimeout(handle);
    },

    now: () => Date.now(),
  });
}
