import { chantSyllableInventory } from "@hanmadi/domain";
import { useCallback, useEffect, useRef, useState } from "react";

import { useAppContainer } from "../../app/AppContainerProvider";
import { RecordingError } from "../../application/sounds/AudioRecordingGateway";
import type { ClickSound } from "../../application/sounds/ClickSound";
import type { ChantLibraryStatus, ChantLibraryViewModel } from "./viewModel";

function toMessage(cause: unknown, fallback: string): string {
  if (cause instanceof RecordingError) return cause.message;
  return fallback;
}

export function useChantLibraryViewModel(): ChantLibraryViewModel {
  const { audio, soundLibrary } = useAppContainer();

  const [recordings, setRecordings] = useState<ReadonlyMap<string, ClickSound>>(
    new Map(),
  );
  const [status, setStatus] = useState<ChantLibraryStatus>("loading");
  const [recordingSyllable, setRecordingSyllable] = useState<string | null>(
    null,
  );
  const [message, setMessage] = useState<string | null>(null);
  const [recordingSeconds, setRecordingSeconds] = useState(0);
  const startedAt = useRef(0);

  const refresh = useCallback(async () => {
    try {
      setRecordings(await soundLibrary.listChantRecordings());
      setStatus("ready");
    } catch (cause) {
      setStatus("error");
      setMessage(toMessage(cause, "녹음한 구음을 불러오지 못했습니다."));
    }
  }, [soundLibrary]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  // Elapsed time is a display counter; it does not drive the recorder.
  useEffect(() => {
    if (status !== "recording") return;

    const handle = setInterval(() => {
      setRecordingSeconds(Math.floor((Date.now() - startedAt.current) / 1000));
    }, 250);
    return () => clearInterval(handle);
  }, [status]);

  const startRecording = useCallback(
    async (syllable: string) => {
      setMessage(null);
      try {
        // A running metronome would end up inside the recording.
        if (audio.status === "ready") {
          try {
            audio.adapters.metronome.stop();
          } catch {
            // The engine may never have started; nothing to stop.
          }
        }

        await soundLibrary.startRecording();
        startedAt.current = Date.now();
        setRecordingSeconds(0);
        setRecordingSyllable(syllable);
        setStatus("recording");
      } catch (cause) {
        setStatus("ready");
        setMessage(toMessage(cause, "녹음을 시작하지 못했습니다."));
      }
    },
    [audio, soundLibrary],
  );

  const stopRecording = useCallback(async () => {
    const syllable = recordingSyllable;
    if (syllable === null) return;

    setStatus("saving");
    try {
      await soundLibrary.finishRecording(syllable, {
        chantSyllable: syllable,
      });
      setRecordingSyllable(null);
      await refresh();
      setMessage(`"${syllable}" 소리를 저장했습니다.`);
    } catch (cause) {
      setStatus("ready");
      setRecordingSyllable(null);
      setMessage(toMessage(cause, "녹음을 저장하지 못했습니다."));
    }
  }, [recordingSyllable, refresh, soundLibrary]);

  const cancelRecording = useCallback(async () => {
    await soundLibrary.cancelRecording();
    setRecordingSyllable(null);
    setRecordingSeconds(0);
    setStatus("ready");
    setMessage(null);
  }, [soundLibrary]);

  const preview = useCallback(
    async (syllable: string) => {
      const recorded = recordings.get(syllable);
      if (!recorded) return;

      try {
        await soundLibrary.previewSound(recorded.id);
      } catch (cause) {
        setMessage(toMessage(cause, "소리를 재생하지 못했습니다."));
      }
    },
    [recordings, soundLibrary],
  );

  const updateTrim = useCallback(
    async (syllable: string, trimStartMs?: number) => {
      const recorded = recordings.get(syllable);
      if (!recorded) return;

      try {
        await soundLibrary.updateTrim(recorded.id, trimStartMs);
        await refresh();
      } catch (cause) {
        setStatus("error");
        setMessage(toMessage(cause, "시작점을 바꾸지 못했습니다."));
      }
    },
    [recordings, refresh, soundLibrary],
  );

  const remove = useCallback(
    async (syllable: string) => {
      const recorded = recordings.get(syllable);
      if (!recorded) return;

      try {
        await soundLibrary.remove(recorded.id);
        await refresh();
      } catch (cause) {
        setStatus("error");
        setMessage(toMessage(cause, "녹음을 지우지 못했습니다."));
      }
    },
    [recordings, refresh, soundLibrary],
  );

  return {
    status,
    syllables: chantSyllableInventory().map((syllable) => {
      const recorded = recordings.get(syllable);
      return {
        syllable,
        isRecorded: recorded !== undefined,
        ...(recorded?.durationMs === undefined
          ? {}
          : { durationMs: recorded.durationMs }),
        ...(recorded?.trimStartMs === undefined
          ? {}
          : { trimStartMs: recorded.trimStartMs }),
      };
    }),
    recordingSyllable,
    message,
    recordingSeconds,
    startRecording,
    stopRecording,
    cancelRecording,
    preview,
    updateTrim,
    remove,
  };
}
