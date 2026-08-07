export type AudioMode = "mock" | "native";

/**
 * The mode is read from an explicit environment flag rather than `__DEV__` so a
 * missing configuration can never turn into a silent fallback onto deterministic
 * mocks. `docs/architecture/ARCHITECTURE.md` requires missing production native
 * modules to surface as an unavailable state instead.
 */
export function resolveAudioMode(
  value: string | undefined = process.env.EXPO_PUBLIC_AUDIO_MODE,
): AudioMode {
  return value === "mock" ? "mock" : "native";
}
