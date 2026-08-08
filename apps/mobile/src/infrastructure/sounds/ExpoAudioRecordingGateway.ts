import {
  RecordingError,
  type AudioRecordingGateway,
  type RecordedAudio,
} from "../../application/sounds/AudioRecordingGateway";

/** The slice of expo-audio's `AudioRecorder` this gateway drives. */
export type Recorder = {
  prepareToRecordAsync(options?: unknown): Promise<void>;
  record(): void;
  stop(): Promise<void>;
  readonly uri: string | null;
};

export type RecordingSession = {
  /**
   * iOS refuses to record unless the audio session allows it, and
   * `AudioMode.allowsRecording` defaults to false. Playback also stays quiet
   * while the session is in record mode, so it must be closed again afterwards.
   */
  setRecordingAllowed(allowed: boolean): Promise<void>;
  createRecorder(): Recorder;
  /** Nested options; `prepareToRecordAsync` flattens them itself. */
  prepareOptions(): unknown;
  now(): number;
};

export class ExpoAudioRecordingGateway implements AudioRecordingGateway {
  private recorder: Recorder | null = null;
  private startedAt = 0;

  constructor(private readonly session: RecordingSession) {}

  async start(): Promise<void> {
    // Order matters: the session has to permit recording before the recorder is
    // prepared, otherwise iOS fails with an opaque session error.
    await this.session.setRecordingAllowed(true);

    let recorder: Recorder;
    try {
      recorder = this.session.createRecorder();
      await recorder.prepareToRecordAsync(this.session.prepareOptions());
      recorder.record();
    } catch (cause) {
      await this.session.setRecordingAllowed(false);
      throw new RecordingError(
        "failed",
        cause instanceof Error
          ? `녹음을 시작하지 못했습니다. (${cause.message})`
          : "녹음을 시작하지 못했습니다.",
      );
    }

    this.recorder = recorder;
    this.startedAt = this.session.now();
  }

  async stop(): Promise<RecordedAudio> {
    const recorder = this.recorder;
    if (!recorder) {
      throw new RecordingError("failed", "녹음이 시작되지 않았습니다.");
    }

    try {
      await recorder.stop();
    } finally {
      this.recorder = null;
      await this.session.setRecordingAllowed(false);
    }

    const uri = recorder.uri;
    if (!uri) {
      throw new RecordingError("failed", "녹음 파일을 만들지 못했습니다.");
    }

    return { uri, durationMs: this.session.now() - this.startedAt };
  }

  async cancel(): Promise<void> {
    const recorder = this.recorder;
    this.recorder = null;
    try {
      await recorder?.stop();
    } catch {
      // A recorder that never started has nothing to release.
    } finally {
      await this.session.setRecordingAllowed(false);
    }
  }
}
