import { createAppContainer } from "./createAppContainer";

/**
 * Web is a layout and flow preview target only, so it deliberately skips the
 * device adapters: `expo-sqlite` needs a WASM worker, and `expo-file-system`
 * has no document directory in a browser. Every store here is in-memory and
 * nothing survives a reload.
 *
 * Audio still resolves through the same path as native. No Turbo Module is
 * registered in a browser, so screens report `unavailable` instead of silently
 * playing a mock — `ARCHITECTURE.md` "Runtime Composition" applies unchanged.
 */
export function createDeviceAppContainer() {
  console.warn(
    "[hanmadi] Web preview: measure cards and settings are in-memory only and are lost on reload.",
  );

  return createAppContainer();
}
