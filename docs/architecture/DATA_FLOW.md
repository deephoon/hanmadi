# Data Flow

## Main Creation Flow

```text
Capture
  | camera/gallery permission and source URI
  v
Crop
  | app-managed cropped image URI, rotation, correction status
  v
Measure Setup
  | BPM, TimeSignature, CountMode, initial PracticeSettings
  v
Rhythm Editor
  | isolated working RhythmEvent[] -> domain validation
  v
Practice Player
  | immutable practice snapshot -> native scheduler config
  v
Local Save
  | repository transaction -> SQLite + image URI
  v
Library/Home selectors refresh
```

Route parameters identify the step or card. Mutable data remains in the scoped flow/editor stores. Entering the editor copies a saved card to a draft. Only an explicit save action writes through the repository.

## Playback Flow

```text
ViewModel start action
  -> NativeMetronome.prepare
  -> NativeMetronome.start(config)
  -> native scheduler uses device/sample clock
  -> beat telemetry event
  -> local visual indicator state
```

No arrow returns from visual indicator state to native scheduling. BPM/pattern changes use explicit native update operations.

## Tuner Flow

```text
Microphone permission
  -> NativeTuner.prepare/start
  -> native microphone frames
  -> native pitch detector
  -> PitchSample(frequency, cents, confidence, level, timestamp)
  -> tuner ViewModel smoothing/display state
```

No input and low confidence are modeled states. Raw audio is never persisted or sent over a network.

## Persistence Flow

The repository validates input, begins a transaction, upserts the card row, replaces dependent rhythm events and practice settings, and commits. An error rolls back the transaction and returns a typed storage error. The draft remains available for retry.

## Error Flows

| Error                       | State owner          | Recovery                                        |
| --------------------------- | -------------------- | ----------------------------------------------- |
| Camera denied               | permission store     | open settings or choose gallery if available    |
| Microphone denied           | permission store     | open settings; metronome remains usable         |
| Crop failed                 | capture flow         | retry crop or choose another image              |
| Measure overflow            | editor domain result | reject operation and preserve events            |
| Measure incomplete          | editor domain result | continue editing or fill gaps with rests        |
| Audio initialization failed | playback store       | stop state and retry prepare                    |
| Output device changed       | interruption store   | native engine reconfigures or reports suspended |
| Phone/Siri/other audio      | interruption store   | suspend, then explicit or policy-based resume   |
| Tuner confidence low        | tuner store          | show hold/volume/noise guidance                 |
| Storage full                | repository error     | preserve draft and ask user to free space       |
