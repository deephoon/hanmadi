import type {
  CropImageRequest,
  ImageAsset,
  ImageWorkflowGateway,
} from "../../application/image/ImageWorkflowGateway";
import { ImageWorkflowError } from "../../application/image/ImageWorkflowGateway";

type PermissionResult = {
  readonly granted: boolean;
  readonly canAskAgain: boolean;
};

type PickerResult =
  | { readonly canceled: true; readonly assets: null }
  | { readonly canceled: false; readonly assets: readonly ImageAsset[] };

type ManipulationResult = ImageAsset;

export type ExpoImageWorkflowDependencies = {
  requestCameraPermission(): Promise<PermissionResult>;
  requestLibraryPermission(): Promise<PermissionResult>;
  launchCamera(): Promise<PickerResult>;
  launchLibrary(): Promise<PickerResult>;
  manipulate(
    uri: string,
    request: CropImageRequest,
  ): Promise<ManipulationResult>;
};

export class ExpoImageWorkflowGateway implements ImageWorkflowGateway {
  constructor(private readonly dependencies: ExpoImageWorkflowDependencies) {}

  async capture(): Promise<ImageAsset> {
    const permission = await this.dependencies.requestCameraPermission();
    if (!permission.granted) {
      throw new ImageWorkflowError(
        "camera-permission-denied",
        "카메라 권한이 필요합니다.",
        permission.canAskAgain,
      );
    }
    return firstAsset(
      await this.dependencies.launchCamera(),
      "capture-cancelled",
    );
  }

  async chooseFromLibrary(): Promise<ImageAsset> {
    const permission = await this.dependencies.requestLibraryPermission();
    if (!permission.granted) {
      throw new ImageWorkflowError(
        "library-permission-denied",
        "사진 보관함 권한이 필요합니다.",
        permission.canAskAgain,
      );
    }
    return firstAsset(
      await this.dependencies.launchLibrary(),
      "selection-cancelled",
    );
  }

  async crop(request: CropImageRequest): Promise<ImageAsset> {
    try {
      return await this.dependencies.manipulate(request.sourceUri, request);
    } catch (cause) {
      if (cause instanceof ImageWorkflowError) throw cause;
      throw new ImageWorkflowError(
        "crop-failed",
        cause instanceof Error ? cause.message : "이미지를 자르지 못했습니다.",
      );
    }
  }
}

function firstAsset(
  result: PickerResult,
  cancellationCode: "capture-cancelled" | "selection-cancelled",
): ImageAsset {
  const asset = result.canceled ? null : result.assets[0];
  if (!asset) {
    throw new ImageWorkflowError(
      cancellationCode,
      "이미지 선택을 취소했습니다.",
    );
  }
  return asset;
}
