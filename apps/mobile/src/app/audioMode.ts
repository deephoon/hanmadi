export type AudioMode = "mock" | "auto";

/**
 * The mode is read from an explicit environment flag rather than `__DEV__` so a
 * missing configuration can never turn into a silent fallback onto deterministic
 * mocks. `docs/architecture/ARCHITECTURE.md` requires missing production native
 * modules to surface as an unavailable state instead.
 *
 * `auto` prefers the native Turbo Modules and falls back to the Expo device
 * engine, which makes sound but does not prove timing. That fallback is labelled
 * in the UI; the silent mock is never chosen implicitly.
 */
export function resolveAudioMode(
  value: string | undefined = process.env.EXPO_PUBLIC_AUDIO_MODE,
): AudioMode {
  return value === "mock" ? "mock" : "auto";
}
