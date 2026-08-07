import { describe, expect, it } from "vitest";

import { ImageWorkflowError } from "../../application/image/ImageWorkflowGateway";
import { ExpoImageWorkflowGateway } from "./ExpoImageWorkflowGateway";

describe("ExpoImageWorkflowGateway", () => {
  it("returns a selected camera asset after permission is granted", async () => {
    const gateway = new ExpoImageWorkflowGateway({
      requestCameraPermission: async () => ({
        granted: true,
        canAskAgain: true,
      }),
      requestLibraryPermission: async () => ({
        granted: true,
        canAskAgain: true,
      }),
      launchCamera: async () => ({
        canceled: false,
        assets: [{ uri: "file:///camera.jpg", width: 1200, height: 800 }],
      }),
      launchLibrary: async () => ({ canceled: true, assets: null }),
      manipulate: async (uri) => ({ uri, width: 1200, height: 800 }),
    });

    await expect(gateway.capture()).resolves.toEqual({
      uri: "file:///camera.jpg",
      width: 1200,
      height: 800,
    });
  });

  it("surfaces blocked camera permission without launching the picker", async () => {
    const gateway = new ExpoImageWorkflowGateway({
      requestCameraPermission: async () => ({
        granted: false,
        canAskAgain: false,
      }),
      requestLibraryPermission: async () => ({
        granted: true,
        canAskAgain: true,
      }),
      launchCamera: async () => ({ canceled: true, assets: null }),
      launchLibrary: async () => ({ canceled: true, assets: null }),
      manipulate: async (uri) => ({ uri, width: 1, height: 1 }),
    });

    await expect(gateway.capture()).rejects.toMatchObject({
      code: "camera-permission-denied",
      canAskAgain: false,
    } satisfies Partial<ImageWorkflowError> & { canAskAgain: boolean });
  });
});
