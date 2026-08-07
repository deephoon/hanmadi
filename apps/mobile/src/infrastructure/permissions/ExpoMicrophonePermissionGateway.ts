import { Linking } from "react-native";

import type {
  MicrophonePermissionGateway,
  MicrophonePermissionResult,
} from "../../application/permissions/MicrophonePermissionGateway";

export class ExpoMicrophonePermissionGateway implements MicrophonePermissionGateway {
  async request(): Promise<MicrophonePermissionResult> {
    const { requestRecordingPermissionsAsync } = await import("expo-audio");
    const response = await requestRecordingPermissionsAsync();
    return {
      granted: response.granted,
      canAskAgain: response.canAskAgain,
    };
  }

  async openSettings(): Promise<void> {
    await Linking.openSettings();
  }
}
