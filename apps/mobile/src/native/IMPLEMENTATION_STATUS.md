# Native implementation status

## Available now

- React Native Codegen-compatible TypeScript specs for `HanmadiMetronome` and `HanmadiTuner`.
- Validating JavaScript adapters that expose the shared audio contracts.
- Deterministic metronome and tuner mocks selected only with `mode: 'mock'`.
- Explicit `NativeAudioUnavailableError` when a production binding is absent.
- Expo camera/library permissions, capture, rotation/crop, app-managed image files, and deterministic test adapters.

## Not implemented

- iOS AVAudioEngine/AVAudioPlayerNode scheduling and AVAudioSession lifecycle.
- Android Oboe C++ scheduling and audio focus/route integration.
- Native microphone capture and pitch detection on either platform.
- VisionKit or ML Kit document-scanner adapters; production currently uses the OS image picker/editor and Expo image manipulation.

The TypeScript audio mocks do not produce sound, read a microphone, or prove timing accuracy. Production composition must not fall back to them automatically.
