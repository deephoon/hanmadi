import { Directory, File, Paths } from "expo-file-system";

import { ExpoImageAssetStore } from "./ExpoImageAssetStore";

export function createExpoImageAssetStore() {
  const root = new Directory(Paths.document, "hanmadi", "cards");

  return new ExpoImageAssetStore({
    rootUri: root.uri,
    ensureRoot: async () => {
      root.create({ intermediates: true, idempotent: true });
    },
    copy: async (sourceUri, destinationUri) => {
      // expo-file-system 19 has no overwrite option on copy, so an existing
      // destination is removed first to keep replacement idempotent.
      const destination = new File(destinationUri);
      if (destination.exists) {
        destination.delete();
      }
      new File(sourceUri).copy(destination);
    },
    exists: (uri) => new File(uri).exists,
    delete: (uri) => new File(uri).delete(),
  });
}
