# Native Modules

## Contract Rule

Turbo Module TypeScript specs are the platform boundary. JavaScript coordinates lifecycle and renders telemetry. Native code owns audio device/session setup, buffer scheduling, sample clocks, microphone capture, pitch detection, route changes, and interruptions.

## NativeMetronome

```ts
type MetronomeConfig = {
  bpm: number;
  numerator: number;
  denominator: number;
  subdivision: number;
  accents: number[];
  countMode: "number" | "rhythm" | "both" | "click";
  soundId: string;
};

interface NativeMetronome {
  prepare(): Promise<void>;
  start(config: MetronomeConfig): void;
  pause(): void;
  resume(): void;
  stop(): void;
  updateBpm(bpm: number): void;
  updatePattern(config: MetronomeConfig): void;
  getPlaybackState(): Promise<PlaybackState>;
}
```

Preparation is required before start. BPM is 30 through 300. Invalid transitions produce typed contract errors. A beat event contains `sequence`, `beatIndex`, `subdivisionIndex`, and native time/sample position and exists only for visualization.

## NativeTuner

```ts
interface NativeTuner {
  prepare(): Promise<void>;
  start(config: TunerConfig): void;
  stop(): void;
  setReferenceFrequency(hz: number): void;
  addPitchListener(listener: PitchListener): Subscription;
}
```

Reference frequency is validated before native application. Pitch samples include confidence and input level so UI can distinguish silence, low level, unstable pitch, and a stable note.

## Platform Direction

- iOS: AVAudioSession, AVAudioEngine, AVAudioPlayerNode, host/sample time scheduling, and native input taps for tuner analysis.
- Android: Oboe low-latency stream in C++, sample-frame scheduling, AudioManager route/focus integration, and native input processing.
- Scanner: VisionKit document camera/crop path on iOS and ML Kit Document Scanner on Android, behind a separate image gateway.

## Current Status

| Capability                    | Contract                              | Deterministic mock                | Production native implementation    |
| ----------------------------- | ------------------------------------- | --------------------------------- | ----------------------------------- |
| Metronome lifecycle           | Implemented and adapter-tested        | Implemented                       | Not implemented                     |
| Sample-clock click scheduling | Documented                            | Not representable as timing proof | Not implemented                     |
| Beat telemetry                | Codegen event and adapter implemented | Implemented                       | Not implemented                     |
| Tuner lifecycle/listeners     | Implemented and contract-tested       | Implemented                       | Not implemented                     |
| Microphone pitch detection    | Payload and listener contract         | Synthetic samples implemented     | Not implemented                     |
| Image capture/crop fallback   | Typed image workflow gateway          | URI/error mock implemented        | Expo picker/manipulator implemented |
| VisionKit/ML Kit scanning     | Platform direction only               | Not applicable                    | Not implemented                     |

`apps/mobile/src/native/specs` parses successfully with the React Native Codegen schema parser. Expo prebuild generates both native projects. This validates the integration boundary only; no native class currently registers `HanmadiMetronome` or `HanmadiTuner`.

No row with an incomplete production implementation may be described as a working release feature.
