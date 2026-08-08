export type RecordedAudio = {
  /** Temporary file produced by the recorder; the caller owns persistence. */
  readonly uri: string;
  readonly durationMs: number;
};

export class RecordingError extends Error {
  readonly code: "permission-denied" | "too-short" | "unsupported" | "failed";

  constructor(
    code: "permission-denied" | "too-short" | "unsupported" | "failed",
    message: string,
  ) {
    super(message);
    this.name = "RecordingError";
    this.code = code;
  }
}

export interface AudioRecordingGateway {
  start(): Promise<void>;
  stop(): Promise<RecordedAudio>;
  cancel(): Promise<void>;
}

/** Used by tests, previews, and the web build, where recording is absent. */
export class UnsupportedAudioRecordingGateway implements AudioRecordingGateway {
  async start(): Promise<void> {
    throw new RecordingError(
      "unsupported",
      "이 환경에서는 녹음을 사용할 수 없습니다.",
    );
  }

  async stop(): Promise<RecordedAudio> {
    throw new RecordingError(
      "unsupported",
      "이 환경에서는 녹음을 사용할 수 없습니다.",
    );
  }

  async cancel(): Promise<void> {}
}
