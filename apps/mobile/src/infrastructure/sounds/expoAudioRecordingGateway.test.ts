import { describe, expect, it } from "vitest";

import { RecordingError } from "../../application/sounds/AudioRecordingGateway";
import { ExpoAudioRecordingGateway } from "./ExpoAudioRecordingGateway";
import {
  flatRecordingOptions,
  nestedRecordingOptions,
} from "./recordingOptions";

type Recorded = {
  readonly prepared: unknown[];
  readonly calls: string[];
};

function createSession(options: { failOnPrepare?: boolean } = {}) {
  const recorded: Recorded = { prepared: [], calls: [] };
  let uri: string | null = "file:///take.wav";
  let clock = 1000;

  const session = {
    setRecordingAllowed: async (allowed: boolean) => {
      recorded.calls.push(`allowRecording:${String(allowed)}`);
    },
    createRecorder: () => {
      recorded.calls.push("createRecorder");
      return {
        prepareToRecordAsync: async (value?: unknown) => {
          recorded.prepared.push(value);
          if (options.failOnPrepare) throw new Error("session busy");
          recorded.calls.push("prepare");
        },
        record: () => {
          recorded.calls.push("record");
        },
        stop: async () => {
          recorded.calls.push("stop");
        },
        get uri() {
          return uri;
        },
      };
    },
    prepareOptions: () => nestedRecordingOptions("ios"),
    now: () => {
      clock += 500;
      return clock;
    },
  };

  return {
    session,
    recorded,
    dropUri: () => {
      uri = null;
    },
  };
}

describe("ExpoAudioRecordingGateway", () => {
  it("allows recording on the audio session before preparing", async () => {
    const { session, recorded } = createSession();
    const gateway = new ExpoAudioRecordingGateway(session);

    await gateway.start();

    // iOS defaults `allowsRecording` to false, so the session must be opened
    // first or the recorder fails with an opaque error.
    expect(recorded.calls).toEqual([
      "allowRecording:true",
      "createRecorder",
      "prepare",
      "record",
    ]);
  });

  it("restores the playback session after stopping", async () => {
    const { session, recorded } = createSession();
    const gateway = new ExpoAudioRecordingGateway(session);

    await gateway.start();
    const captured = await gateway.stop();

    expect(recorded.calls.at(-1)).toBe("allowRecording:false");
    expect(captured.uri).toBe("file:///take.wav");
    expect(captured.durationMs).toBeGreaterThan(0);
  });

  it("prepares with the nested options expo-audio expects", async () => {
    const { session, recorded } = createSession();
    const gateway = new ExpoAudioRecordingGateway(session);

    await gateway.start();

    // `prepareToRecordAsync` re-flattens internally, so it must receive the
    // nested form or every platform-specific key is dropped.
    expect(recorded.prepared[0]).toHaveProperty("ios");
    expect(recorded.prepared[0]).toHaveProperty("android");
  });

  it("closes the session again when preparing fails", async () => {
    const { session, recorded } = createSession({ failOnPrepare: true });
    const gateway = new ExpoAudioRecordingGateway(session);

    await expect(gateway.start()).rejects.toThrow(RecordingError);
    expect(recorded.calls.at(-1)).toBe("allowRecording:false");
  });

  it("reports a missing file instead of returning an empty recording", async () => {
    const { session, dropUri } = createSession();
    const gateway = new ExpoAudioRecordingGateway(session);

    await gateway.start();
    dropUri();

    await expect(gateway.stop()).rejects.toThrow(RecordingError);
  });

  it("releases the session when a recording is cancelled", async () => {
    const { session, recorded } = createSession();
    const gateway = new ExpoAudioRecordingGateway(session);

    await gateway.start();
    await gateway.cancel();

    expect(recorded.calls.at(-1)).toBe("allowRecording:false");
  });
});

describe("recording options", () => {
  it("keeps the platform block for prepare and flattens it for the constructor", () => {
    const nested = nestedRecordingOptions("ios");
    const flat = flatRecordingOptions("ios");

    expect(nested).toHaveProperty("ios");
    expect(flat).not.toHaveProperty("ios");
    expect(flat).toHaveProperty("outputFormat");
    expect(flat.sampleRate).toBe(44100);
    expect(flat.numberOfChannels).toBe(1);
  });
});
