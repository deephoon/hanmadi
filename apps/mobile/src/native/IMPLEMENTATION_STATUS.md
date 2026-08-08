# Native implementation status

## Available now

- React Native Codegen-compatible TypeScript specs for `HanmadiMetronome` and `HanmadiTuner`.
- Validating JavaScript adapters that expose the shared audio contracts.
- Deterministic metronome and tuner mocks selected only with `mode: 'mock'`.
- Explicit `NativeAudioUnavailableError` when a production binding is absent.
- An `expo-audio` device engine that loops a JavaScript-rendered measure, used when no Turbo Module is linked. It makes sound; it does not prove timing.
- Recorded click sounds: capture, storage, selection, and mixing into the rendered measure.
- Expo camera/library permissions, capture, rotation/crop, app-managed image files, and deterministic test adapters.

## Not implemented

- iOS AVAudioEngine/AVAudioPlayerNode scheduling and AVAudioSession lifecycle.
- Android Oboe C++ scheduling and audio focus/route integration.
- Native microphone capture and pitch detection on either platform.
- VisionKit or ML Kit document-scanner adapters; production currently uses the OS image picker/editor and Expo image manipulation.

The TypeScript audio mocks do not produce sound, read a microphone, or prove timing accuracy. Production composition must not fall back to them automatically.

The device engine is not a mock: it plays real audio. It is still not the product engine, and the UI says so on every screen that uses it.
