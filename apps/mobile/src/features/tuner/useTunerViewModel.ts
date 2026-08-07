import { useEffect, useState } from "react";
import { useStore } from "zustand";

import { useAppContainer } from "../../app/AppContainerProvider";
import { REFERENCE_A4_SETTING_KEY } from "../../application/settings/settingKeys";
import type { TunerViewModel } from "./viewModel";

const DEFAULT_REFERENCE_A4_HZ = 440;

function readReferenceFrequency(value: unknown): number {
  return typeof value === "number" &&
    Number.isInteger(value) &&
    value >= 400 &&
    value <= 480
    ? value
    : DEFAULT_REFERENCE_A4_HZ;
}

export function useTunerViewModel(): TunerViewModel {
  const { audio, microphonePermissions, settings, tunerStore } =
    useAppContainer();
  const status = useStore(tunerStore, (state) => state.status);
  const sample = useStore(tunerStore, (state) => state.latestSample);
  const errorMessage = useStore(tunerStore, (state) => state.errorMessage);
  const [permissionBlocked, setPermissionBlocked] = useState(false);
  const tuner = audio.status === "ready" ? audio.adapters.tuner : null;

  useEffect(() => {
    if (!tuner) return;
    const subscription = tuner.addPitchListener((pitch) => {
      tunerStore.getState().receivePitch(pitch);
    });
    return () => {
      subscription.remove();
      if (tunerStore.getState().status.startsWith("listening")) {
        try {
          tuner.stop();
        } catch {}
      }
      tunerStore.getState().stop();
    };
  }, [tuner, tunerStore]);

  async function start(): Promise<void> {
    if (permissionBlocked) {
      await microphonePermissions.openSettings();
      return;
    }
    if (audio.status === "unavailable") {
      tunerStore.getState().fail(audio.reason);
      return;
    }
    if (!tuner || status === "preparing" || status.startsWith("listening")) {
      return;
    }

    tunerStore.getState().beginPreparing();
    try {
      const permission = await microphonePermissions.request();
      if (!permission.granted) {
        setPermissionBlocked(!permission.canAskAgain);
        tunerStore.getState().markDenied();
        return;
      }
      setPermissionBlocked(false);
      await tuner.prepare();
      tuner.start({
        referenceA4Hz: readReferenceFrequency(
          settings.get(REFERENCE_A4_SETTING_KEY),
        ),
        minimumFrequencyHz: 40,
        maximumFrequencyHz: 2_000,
      });
      tunerStore.getState().startListening();
    } catch (cause) {
      tunerStore
        .getState()
        .fail(
          cause instanceof Error
            ? cause.message
            : "튜너를 시작하지 못했습니다.",
        );
    }
  }

  function stop(): void {
    if (!tuner) return;
    try {
      tuner.stop();
      tunerStore.getState().stop();
    } catch (cause) {
      tunerStore
        .getState()
        .fail(
          cause instanceof Error
            ? cause.message
            : "튜너를 정지하지 못했습니다.",
        );
    }
  }

  return {
    status,
    noteName: sample?.noteName ?? null,
    frequencyHz: sample?.frequencyHz ?? null,
    cents: sample?.cents ?? null,
    isPermissionBlocked: permissionBlocked,
    message: messageForStatus(status, errorMessage, permissionBlocked),
    start,
    stop,
  };
}

function messageForStatus(
  status: TunerViewModel["status"],
  errorMessage: string | null,
  permissionBlocked: boolean,
): string {
  if (status === "idle") return "시작하면 마이크로 음정을 분석합니다.";
  if (status === "preparing") return "마이크를 준비하고 있습니다.";
  if (status === "listening-no-input") return "악기 소리를 내주세요.";
  if (status === "listening-unstable")
    return "소리를 조금 더 길게 유지해주세요.";
  if (status === "listening-stable") return "음정을 확인하세요.";
  if (status === "denied")
    return permissionBlocked
      ? "마이크 권한이 차단되었습니다. 기기 설정에서 허용해주세요."
      : "튜너를 사용하려면 마이크 권한이 필요합니다.";
  if (status === "interrupted")
    return "다른 오디오 사용으로 튜너가 중단되었습니다.";
  return errorMessage ?? "튜너를 사용할 수 없습니다.";
}
