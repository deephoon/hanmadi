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
      await new File(sourceUri).copy(new File(destinationUri), {
        overwrite: true,
      });
    },
    exists: (uri) => new File(uri).exists,
    delete: (uri) => new File(uri).delete(),
  });
}
