# Hanmadi Foundation Design

## Status

Accepted for implementation on 2026-08-04 through the user's instruction to proceed with environment setup.

## Product Boundary

Hanmadi is a local-first React Native practice tool for turning one photographed measure into a repeatable rhythm exercise. The MVP covers the four-step flow Capture -> Setup -> Rhythm Editor -> Practice, plus independent metronome, chromatic tuner, library, and settings screens.

The MVP does not include authentication, server storage, automatic music recognition, social features, full score editing, or JavaScript-timed audio scheduling.

## Architecture

The repository is an npm-workspaces monorepo:

- `apps/mobile`: Expo Prebuild React Native application, navigation, application state, persistence adapters, native module adapters, and screen skeletons.
- `packages/domain`: framework-free entities, value types, validation, and rhythm editing functions.
- `packages/audio-contracts`: framework-free metronome and tuner contracts plus deterministic mocks.
- `packages/design-tokens`: token schema and UI component prop contracts without visual styling decisions.
- `packages/test-utils`: reusable fixtures and in-memory adapters.

Dependencies point inward. Screens use ViewModels and application actions. Application code depends on domain and port contracts. Infrastructure code implements repository, settings, image, permission, and native audio ports. The domain never imports React Native, Zustand, SQLite, MMKV, or navigation.

## Mobile Stack

The mobile app uses Expo Prebuild with a Custom Development Build, React Native New Architecture, TypeScript strict mode, and React Navigation. React Navigation is selected over Expo Router because explicit typed route parameters keep navigation contracts separate from replaceable screen files.

Zustand stores are feature-scoped:

- capture flow state holds source and cropped image metadata until setup completes;
- rhythm editor state holds a working draft and never mutates a persisted card directly;
- playback state mirrors native engine lifecycle but does not schedule sound;
- tuner state contains analysis display data only;
- permission and interruption state remain separate from feature data;
- screen-only interaction state remains local React state.

## Domain Model

Rhythm durations and positions use integer ticks with a whole note equal to 960 ticks. `TimeSignature.totalMeasureTicks` is derived from numerator, denominator, and ticks per beat and is validated against the canonical calculation.

Rhythm events use half-open intervals `[startTick, startTick + durationTicks)`. Overlap and measure overflow are invalid. Editing operations return explicit result objects rather than partially mutating input. Normalization sorts events and produces immutable copies. Filling remaining duration inserts rest events into gaps using supported note values.

## Persistence

SQLite stores measure card metadata, practice settings, time signatures, and rhythm events in normalized tables. Cropped images remain in app-managed files and SQLite stores their URI. A repository transaction writes a complete card atomically. MMKV is limited to small preferences such as the last BPM and default count mode.

Runtime validation protects data loaded from storage. In-memory repository and settings implementations support tests and preview mode.

## Native Contracts

The TypeScript contracts are stable before platform implementations. `NativeMetronome` requires `prepare` before `start`; invalid BPM values are rejected; pause, resume, stop, app background, device route changes, and audio interruptions have explicit states. Native sample position or audio device time is the master clock. Beat callbacks are visual telemetry only.

The production iOS target is AVAudioEngine with AVAudioPlayerNode. The Android target is an Oboe-backed C++ scheduler exposed through a Turbo Native Module. The tuner uses native microphone capture and pitch detection with confidence reporting. Initial delivery may contain native registration skeletons and deterministic mocks, but no `setInterval -> play()` fallback.

## Image Boundary

Capture and crop use an `ImageCaptureGateway` contract. The production direction is VisionKit on iOS and ML Kit Document Scanner on Android, or a verified New-Architecture-compatible equivalent. The initial application skeleton may use a mock gateway and records native scanning as incomplete. No optical music recognition is included.

## Navigation and UI Contracts

The root contains three tabs: Practice, Metronome, and Tuner. Practice owns a stack for home, capture, crop, setup, editor, player, library, and settings. Route parameters carry identifiers or small setup values, never full mutable stores.

Each screen exposes a ViewModel or selector with data, explicit loading/empty/error states, and actions. Visual components accept domain-neutral props. Antigravity can replace screen markup and component implementations without changing domain functions, repositories, native contracts, route names, or ViewModel shapes.

## Error Handling

The flow models camera and microphone denial, crop failure, measure overflow, incomplete measures, audio initialization failure, output device changes, audio interruption, low tuner confidence, and storage exhaustion. Recoverable errors include a recovery action. Persistence failures preserve the editor draft. Audio errors stop or suspend playback without claiming that native sound continues.

## Testing

- Vitest verifies domain, state, repositories, and deterministic native mocks.
- React Native Testing Library verifies navigation-facing screen behavior and state rendering.
- XCTest and Android native unit tests are reserved for real scheduler and tuner implementations.
- CI runs format/lint, strict typecheck, unit tests, UI tests, Expo configuration/export validation, and platform build validation where runners support it.

The domain test suite covers all requested measure arithmetic and editing cases. State tests cover draft separation, flow data, permissions, audio errors, and no-input tuner state. Native contract tests cover preparation, transitions, BPM bounds, listener disposal, backgrounding, and interruptions.

## Delivery Definition

This foundation is complete only when commands run from a clean install, tests and typecheck pass, the app skeleton navigates using mocks, required documents reflect the code, and unfinished native work is labeled as unfinished. A mock or registration skeleton is never reported as a functioning native audio, tuner, or scanner implementation.

## Known Initial Constraints

- The local environment currently has Node.js 22 and npm 10 but no detected Java runtime.
- A usable local Xcode build toolchain was not detected during initial inspection.
- GitHub CLI authentication is currently invalid, so issue and pull-request creation require re-authentication.
- Remote `main` initially contains only `README.md`; local `concept.md` and `docs/GITHUB_WORKFLOW_RULES.md` are untracked inputs supplied for this foundation branch.
