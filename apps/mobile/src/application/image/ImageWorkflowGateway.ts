export type ImageAsset = {
  readonly uri: string;
  readonly width?: number;
  readonly height?: number;
};

export type NormalizedCropRegion = {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
};

export type CropImageRequest = {
  readonly sourceUri: string;
  readonly rotationDegrees: 0 | 90 | 180 | 270;
  readonly region?: NormalizedCropRegion;
};

export interface ImageWorkflowGateway {
  capture(): Promise<ImageAsset>;
  chooseFromLibrary(): Promise<ImageAsset>;
  crop(request: CropImageRequest): Promise<ImageAsset>;
}

export type ImageWorkflowErrorCode =
  | "camera-permission-denied"
  | "library-permission-denied"
  | "capture-cancelled"
  | "selection-cancelled"
  | "crop-failed"
  | "native-module-unavailable";

export class ImageWorkflowError extends Error {
  readonly code: ImageWorkflowErrorCode;
  readonly canAskAgain: boolean | undefined;

  constructor(
    code: ImageWorkflowErrorCode,
    message: string,
    canAskAgain?: boolean,
  ) {
    super(message);
    this.name = "ImageWorkflowError";
    this.code = code;
    this.canAskAgain = canAskAgain;
  }
}

type InMemoryImageWorkflowOptions = {
  readonly capturedImageUri?: string;
  readonly libraryImageUri?: string;
  readonly croppedImageUri?: string;
  readonly cropFailure?: boolean;
};

export class InMemoryImageWorkflowGateway implements ImageWorkflowGateway {
  private readonly options: InMemoryImageWorkflowOptions;

  constructor(options: InMemoryImageWorkflowOptions = {}) {
    this.options = options;
  }

  async capture(): Promise<ImageAsset> {
    return { uri: this.options.capturedImageUri ?? "mock://captured-score" };
  }

  async chooseFromLibrary(): Promise<ImageAsset> {
    return { uri: this.options.libraryImageUri ?? "mock://library-score" };
  }

  async crop(request: CropImageRequest): Promise<ImageAsset> {
    if (this.options.cropFailure) {
      throw new ImageWorkflowError("crop-failed", "The mock image crop failed");
    }
    if (request.sourceUri.trim().length === 0) {
      throw new ImageWorkflowError(
        "crop-failed",
        "A source image URI is required",
      );
    }
    return { uri: this.options.croppedImageUri ?? "mock://cropped-measure" };
  }
}
