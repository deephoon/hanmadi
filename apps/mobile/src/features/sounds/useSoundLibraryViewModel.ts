import { useCallback, useEffect, useState } from "react";

import { useAppContainer } from "../../app/AppContainerProvider";
import { RecordingError } from "../../application/sounds/AudioRecordingGateway";
import type { ClickSound } from "../../application/sounds/ClickSound";
import type { SoundLibraryStatus, SoundLibraryViewModel } from "./viewModel";

function toMessage(cause: unknown, fallback: string): string {
  if (cause instanceof RecordingError) return cause.message;
  return fallback;
}

export function useSoundLibraryViewModel(): SoundLibraryViewModel {
  const { soundLibrary } = useAppContainer();

  const [sounds, setSounds] = useState<readonly ClickSound[]>([]);
  const [selectedId, setSelectedId] = useState(() => soundLibrary.selectedId());
  const [status, setStatus] = useState<SoundLibraryStatus>("loading");
  const [message, setMessage] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    try {
      const list = await soundLibrary.list();
      setSounds(list);
      setSelectedId(soundLibrary.selectedId());
      setStatus("ready");
    } catch (cause) {
      setStatus("error");
      setMessage(toMessage(cause, "소리 목록을 불러오지 못했습니다."));
    }
  }, [soundLibrary]);

  useEffect(() => {
    void refresh();
  }, [refresh]);

  const select = useCallback(
    async (soundId: string) => {
      setMessage(null);
      try {
        await soundLibrary.select(soundId);
        setSelectedId(soundLibrary.selectedId());
      } catch (cause) {
        setStatus("error");
        setMessage(toMessage(cause, "소리를 선택하지 못했습니다."));
      }
    },
    [soundLibrary],
  );

  const startRecording = useCallback(async () => {
    setMessage(null);
    try {
      await soundLibrary.startRecording();
      setStatus("recording");
    } catch (cause) {
      setStatus("ready");
      setMessage(toMessage(cause, "녹음을 시작하지 못했습니다."));
    }
  }, [soundLibrary]);

  const stopRecording = useCallback(async () => {
    setStatus("saving");
    try {
      const saved = await soundLibrary.finishRecording(
        `내 소리 ${new Date().getHours()}시 ${new Date().getMinutes()}분`,
      );
      await soundLibrary.select(saved.id);
      await refresh();
      setMessage(`"${saved.name}"을 메트로놈 소리로 사용합니다.`);
    } catch (cause) {
      setStatus("ready");
      setMessage(toMessage(cause, "녹음을 저장하지 못했습니다."));
    }
  }, [refresh, soundLibrary]);

  const cancelRecording = useCallback(async () => {
    await soundLibrary.cancelRecording();
    setStatus("ready");
    setMessage(null);
  }, [soundLibrary]);

  const remove = useCallback(
    async (soundId: string) => {
      try {
        await soundLibrary.remove(soundId);
        await refresh();
      } catch (cause) {
        setStatus("error");
        setMessage(toMessage(cause, "소리를 삭제하지 못했습니다."));
      }
    },
    [refresh, soundLibrary],
  );

  return {
    status,
    sounds: sounds.map((sound) => ({
      id: sound.id,
      name: sound.name,
      kind: sound.kind,
      isSelected: sound.id === selectedId,
    })),
    message,
    isRecordingSupported: true,
    select,
    startRecording,
    stopRecording,
    cancelRecording,
    remove,
  };
}
