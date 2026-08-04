import { createStore } from "zustand/vanilla";

export type PermissionKind = "camera" | "microphone" | "photoLibrary";
export type PermissionStatus =
  "unknown" | "requesting" | "granted" | "denied" | "blocked";

export type PermissionValue = {
  readonly status: PermissionStatus;
  readonly canAskAgain: boolean;
};

export type PermissionStoreState = {
  readonly camera: PermissionValue;
  readonly microphone: PermissionValue;
  readonly photoLibrary: PermissionValue;
  beginRequest(kind: PermissionKind): void;
  setGranted(kind: PermissionKind): void;
  setDenied(kind: PermissionKind, canAskAgain: boolean): void;
  reset(kind: PermissionKind): void;
};

const unknownPermission: PermissionValue = {
  status: "unknown",
  canAskAgain: true,
};

export function createPermissionStore() {
  return createStore<PermissionStoreState>()((set) => {
    const update = (kind: PermissionKind, value: PermissionValue) =>
      set({ [kind]: value });
    return {
      camera: unknownPermission,
      microphone: unknownPermission,
      photoLibrary: unknownPermission,
      beginRequest: (kind) =>
        update(kind, { status: "requesting", canAskAgain: true }),
      setGranted: (kind) =>
        update(kind, { status: "granted", canAskAgain: true }),
      setDenied: (kind, canAskAgain) =>
        update(kind, {
          status: canAskAgain ? "denied" : "blocked",
          canAskAgain,
        }),
      reset: (kind) => update(kind, unknownPermission),
    };
  });
}
