import type { MeasureCard } from "@hanmadi/domain";

export type RepositoryErrorCode = "corrupt" | "full" | "not-found" | "unknown";

export class RepositoryError extends Error {
  readonly code: RepositoryErrorCode;

  constructor(
    code: RepositoryErrorCode,
    message: string,
    options?: ErrorOptions,
  ) {
    super(message, options);
    this.name = "RepositoryError";
    this.code = code;
  }
}

export interface MeasureCardRepository {
  list(): Promise<readonly MeasureCard[]>;
  getById(id: string): Promise<MeasureCard | null>;
  save(card: MeasureCard): Promise<void>;
  remove(id: string): Promise<boolean>;
}
