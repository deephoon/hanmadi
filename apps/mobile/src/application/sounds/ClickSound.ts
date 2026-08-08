/**
 * A selectable metronome voice. Built-in sounds are synthesized by the engine;
 * recorded sounds point at a file the user captured on this device.
 */
export type ClickSound = {
  readonly id: string;
  readonly name: string;
  readonly kind: "builtin" | "recorded";
  /** Empty for built-in sounds, which have no file on disk. */
  readonly uri: string;
  readonly durationMs: number;
  readonly createdAt?: string;
  readonly trimStartMs?: number;
  readonly trimEndMs?: number;
};

export const BUILTIN_CLICK_SOUND_ID = "builtin.click";

export const BUILTIN_CLICK_SOUNDS: readonly ClickSound[] = [
  {
    id: BUILTIN_CLICK_SOUND_ID,
    name: "기본 클릭",
    kind: "builtin",
    uri: "",
    durationMs: 35,
    createdAt: "1970-01-01T00:00:00.000Z",
  },
];

export function isBuiltinClickSound(soundId: string): boolean {
  return BUILTIN_CLICK_SOUNDS.some((sound) => sound.id === soundId);
}
