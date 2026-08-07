import { describe, expect, it } from "vitest";

import {
  ImageWorkflowError,
  InMemoryImageWorkflowGateway,
} from "./ImageWorkflowGateway";

describe("InMemoryImageWorkflowGateway", () => {
  it("returns stable capture and crop results for previews", async () => {
    const gateway = new InMemoryImageWorkflowGateway({
      capturedImageUri: "mock://captured-score",
      croppedImageUri: "mock://cropped-measure",
    });

    await expect(gateway.capture()).resolves.toEqual({
      uri: "mock://captured-score",
    });
    await expect(
      gateway.crop({ sourceUri: "mock://captured-score", rotationDegrees: 90 }),
    ).resolves.toEqual({ uri: "mock://cropped-measure" });
  });

  it("surfaces a typed crop failure", async () => {
    const gateway = new InMemoryImageWorkflowGateway({ cropFailure: true });

    await expect(
      gateway.crop({ sourceUri: "mock://captured-score", rotationDegrees: 0 }),
    ).rejects.toMatchObject({
      code: "crop-failed",
    } satisfies Partial<ImageWorkflowError>);
  });
});
