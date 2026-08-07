export type PersistedImageAsset = {
  readonly uri: string;
  readonly created: boolean;
};

/**
 * Owns only files copied into Hanmadi's document directory. Implementations
 * must never delete picker, camera, cache, or otherwise unknown source files.
 */
export interface ImageAssetStore {
  persist(sourceUri: string, assetKey: string): Promise<PersistedImageAsset>;
  remove(uri: string): Promise<void>;
}

export class PassthroughImageAssetStore implements ImageAssetStore {
  async persist(sourceUri: string): Promise<PersistedImageAsset> {
    return { uri: sourceUri, created: false };
  }

  async remove(): Promise<void> {}
}
