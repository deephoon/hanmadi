# 한마디 Product Requirements Document

## Product Definition

한마디 is a local-first practice tool that helps a musician turn one difficult photographed measure into a repeatable spoken and percussive rhythm exercise. It is not a full score reader or a general music-production tool.

## User Problem

Musicians frequently need to isolate a short rhythm from a paper score. Existing metronomes do not preserve the visual context, while automated score recognition adds correction work and uncertainty. Hanmadi keeps the input deliberate: crop one measure, enter its meter and rhythm, validate it, and practice immediately.

## MVP Outcomes

- A first-time user can reach practice without login.
- One screen asks for one primary decision.
- Capture, crop, setup, rhythm entry, practice, local save, metronome, and tuner flows have explicit success and recovery states.
- Tap input is always available alongside drag and drop.
- Measure arithmetic is exact and blocks overflow.
- Audio timing remains correct when the JS thread renders slowly because native audio owns the clock.

## Primary Flow

1. Capture a score or select an image.
2. Crop, rotate, and correct one measure.
3. Confirm BPM, meter, and counting mode using useful defaults.
4. Insert or move notes and rests while the domain validates capacity.
5. Practice with independently enabled number voice, rhythm voice, click, and percussion layers.
6. Save the card locally.

## Independent Tools

- Metronome: 30-300 BPM, supported and custom meters, subdivisions, accents, sound selection, visual beat telemetry, and native background behavior.
- Tuner: chromatic analysis, instrument profiles, reference A4 frequency, nearest note, cents, confidence, level, and no-input/unstable states.

## Defaults

- BPM: 80
- Meter: 4/4
- Count mode: number
- Count-in: 1 bar
- Repeat: enabled
- First beat: accented

## Required Failure States

- Camera or microphone permission denied
- Crop failed
- Measure overflow or incomplete measure
- Audio initialization failed
- Output route changed
- Phone, Siri, or another audio session interrupted playback
- Tuner input confidence too low or no input is present
- Device storage is full

Recoverable failures expose an action. A save failure keeps the working draft. Permission denial never traps the user in a request loop.

## Privacy

Score images and microphone audio remain on device. No account, backend, analytics upload, or image/audio logging is included. The app requests only required camera, photo, microphone, and local file permissions.

## Non-goals

- Optical music recognition or automatic note extraction
- Full-score playback or MusicXML editing
- Social, sharing, teacher assignment, or cloud sync features
- Timing evaluation of a user's percussion hits
- Authentication, server APIs, subscriptions, or purchases

## Acceptance Criteria

- All ten requested screens are reachable through typed navigation.
- Requested domain and application state tests pass.
- Deterministic audio/tuner mocks enforce the same lifecycle contract as production adapters.
- No JavaScript timer schedules audio.
- SQLite and settings adapters are behind testable ports.
- UI contracts and handoff documentation let Antigravity replace visual implementations without moving business rules.
- Incomplete platform-native functions are named and cannot be mistaken for working production features.

