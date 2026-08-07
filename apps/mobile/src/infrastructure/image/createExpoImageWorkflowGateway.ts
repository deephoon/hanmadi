import { manipulateAsync, SaveFormat } from "expo-image-manipulator";
import * as ImagePicker from "expo-image-picker";

import { ExpoImageWorkflowGateway } from "./ExpoImageWorkflowGateway";

export function createExpoImageWorkflowGateway() {
  return new ExpoImageWorkflowGateway({
    requestCameraPermission: async () => {
      const response = await ImagePicker.requestCameraPermissionsAsync();
      return {
        granted: response.granted,
        canAskAgain: response.canAskAgain,
      };
    },
    requestLibraryPermission: async () => {
      const response = await ImagePicker.requestMediaLibraryPermissionsAsync();
      return {
        granted: response.granted,
        canAskAgain: response.canAskAgain,
      };
    },
    launchCamera: async () =>
      ImagePicker.launchCameraAsync({
        mediaTypes: ["images"],
        allowsEditing: true,
        quality: 1,
      }),
    launchLibrary: async () =>
      ImagePicker.launchImageLibraryAsync({
        mediaTypes: ["images"],
        allowsEditing: true,
        quality: 1,
      }),
    manipulate: async (uri, request) => {
      const rotated = await manipulateAsync(
        uri,
        request.rotationDegrees === 0
          ? []
          : [{ rotate: request.rotationDegrees }],
        { compress: 0.95, format: SaveFormat.JPEG },
      );
      if (!request.region) return rotated;

      const region = request.region;
      return manipulateAsync(
        rotated.uri,
        [
          {
            crop: {
              originX: Math.round(region.x * rotated.width),
              originY: Math.round(region.y * rotated.height),
              width: Math.round(region.width * rotated.width),
              height: Math.round(region.height * rotated.height),
            },
          },
        ],
        { compress: 0.95, format: SaveFormat.JPEG },
      );
    },
  });
}
