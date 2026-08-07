import { describe, expect, it } from "vitest";

import { ExpoImageAssetStore } from "./ExpoImageAssetStore";

describe("ExpoImageAssetStore", () => {
  it("copies a temporary crop into the owned document directory", async () => {
    const operations: string[] = [];
    const store = new ExpoImageAssetStore({
      rootUri: "file:///documents/hanmadi/cards",
      ensureRoot: async () => {
        operations.push("ensure");
      },
      copy: async (source, destination) => {
        operations.push(`copy:${source}->${destination}`);
      },
      exists: () => true,
      delete: () => undefined,
    });

    await expect(
      store.persist("file:///cache/crop.jpg", "card:1/revision"),
    ).resolves.toEqual({
      uri: "file:///documents/hanmadi/cards/card_1_revision.jpg",
      created: true,
    });
    expect(operations).toEqual([
      "ensure",
      "copy:file:///cache/crop.jpg->file:///documents/hanmadi/cards/card_1_revision.jpg",
    ]);
  });

  it("never copies or deletes files outside its owned directory", async () => {
    const deleted: string[] = [];
    const store = new ExpoImageAssetStore({
      rootUri: "file:///documents/hanmadi/cards/",
      ensureRoot: async () => undefined,
      copy: async () => undefined,
      exists: () => true,
      delete: (uri) => deleted.push(uri),
    });
    const owned = "file:///documents/hanmadi/cards/card-1.jpg";

    await expect(store.persist(owned, "unused")).resolves.toEqual({
      uri: owned,
      created: false,
    });
    await store.remove("file:///photos/user-original.jpg");
    await store.remove(owned);

    expect(deleted).toEqual([owned]);
  });
});
