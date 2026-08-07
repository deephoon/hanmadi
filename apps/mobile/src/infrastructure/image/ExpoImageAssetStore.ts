import type {
  ImageAssetStore,
  PersistedImageAsset,
} from "../../application/image/ImageAssetStore";

export type ExpoImageAssetStoreDependencies = {
  readonly rootUri: string;
  ensureRoot(): Promise<void>;
  copy(sourceUri: string, destinationUri: string): Promise<void>;
  exists(uri: string): boolean;
  delete(uri: string): void;
};

export class ExpoImageAssetStore implements ImageAssetStore {
  private readonly rootUri: string;

  constructor(private readonly dependencies: ExpoImageAssetStoreDependencies) {
    this.rootUri = `${dependencies.rootUri.replace(/\/+$/, "")}/`;
  }

  async persist(
    sourceUri: string,
    assetKey: string,
  ): Promise<PersistedImageAsset> {
    if (this.isOwned(sourceUri)) {
      return { uri: sourceUri, created: false };
    }

    await this.dependencies.ensureRoot();
    const safeKey = assetKey.replace(/[^a-zA-Z0-9_-]/g, "_");
    const destinationUri = `${this.rootUri}${safeKey}.jpg`;
    await this.dependencies.copy(sourceUri, destinationUri);
    return { uri: destinationUri, created: true };
  }

  async remove(uri: string): Promise<void> {
    if (!this.isOwned(uri) || !this.dependencies.exists(uri)) return;
    this.dependencies.delete(uri);
  }

  private isOwned(uri: string): boolean {
    return uri.startsWith(this.rootUri);
  }
}
