import type { ClickSound } from "./ClickSound";

export class ClickSoundRepositoryError extends Error {
  readonly code: "corrupt" | "not-found" | "io";

  constructor(code: "corrupt" | "not-found" | "io", message: string) {
    super(message);
    this.name = "ClickSoundRepositoryError";
    this.code = code;
  }
}

export interface ClickSoundRepository {
  /** Recorded sounds only; built-ins live in code, not storage. */
  list(): Promise<readonly ClickSound[]>;
  save(sound: ClickSound): Promise<void>;
  rename(soundId: string, name: string): Promise<boolean>;
  updateTrim(
    soundId: string,
    trimStartMs?: number,
    trimEndMs?: number,
  ): Promise<boolean>;
  remove(soundId: string): Promise<boolean>;
}

export class InMemoryClickSoundRepository implements ClickSoundRepository {
  private readonly sounds = new Map<string, ClickSound>();

  async list(): Promise<readonly ClickSound[]> {
    return [...this.sounds.values()].sort((left, right) =>
      (right.createdAt ?? "").localeCompare(left.createdAt ?? ""),
    );
  }

  async save(sound: ClickSound): Promise<void> {
    this.sounds.set(sound.id, sound);
  }

  async rename(soundId: string, name: string): Promise<boolean> {
    const existing = this.sounds.get(soundId);
    if (!existing) return false;
    this.sounds.set(soundId, { ...existing, name });
    return true;
  }

  async updateTrim(
    soundId: string,
    trimStartMs?: number,
    trimEndMs?: number,
  ): Promise<boolean> {
    const existing = this.sounds.get(soundId);
    if (!existing) return false;
    this.sounds.set(soundId, {
      ...existing,
      ...(trimStartMs === undefined ? {} : { trimStartMs }),
      ...(trimEndMs === undefined ? {} : { trimEndMs }),
    });
    return true;
  }

  async remove(soundId: string): Promise<boolean> {
    return this.sounds.delete(soundId);
  }
}
