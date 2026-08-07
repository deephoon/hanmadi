# State Model

## State Ownership

| State                                           | Owner                      | Persistence        | Notes                                       |
| ----------------------------------------------- | -------------------------- | ------------------ | ------------------------------------------- |
| Button press, sheet visibility, selection focus | screen/component           | none               | local React state                           |
| Capture/crop/setup flow                         | practice-flow store        | none until save    | reset on cancel                             |
| Rhythm editor draft                             | editor store               | explicit save only | cloned from persisted card                  |
| Measure card collection                         | repository/query ViewModel | SQLite             | not duplicated as editable global state     |
| Playback lifecycle                              | playback store             | none               | mirrors native state; no scheduler          |
| Beat visualization                              | player/metronome component | none               | never global, never schedules audio         |
| Tuner analysis                                  | tuner store                | none               | latest stable/no-input/error display state  |
| Camera/microphone permission                    | permission store           | OS is authority    | requested/denied/blocked/granted            |
| Audio interruption/route                        | interruption store         | none               | reflects native events                      |
| Small user defaults                             | settings port              | SQLite key-value   | BPM, A4 reference, screen awake, onboarding |

## Editor Invariant

Opening a saved card creates an immutable baseline and an independent draft. Editor operations replace the draft's rhythm array with domain results. Repository data changes only after explicit save succeeds. Cancel discards the draft. A storage failure preserves it.

## Playback States

`idle -> preparing -> ready -> playing -> paused -> playing -> stopped`

Preparation failure produces `error`. Interruption produces `suspended` with a reason. Stop is valid from ready, playing, paused, suspended, or error and returns a stable stopped state. UI state does not claim that audio is playing until the native adapter confirms a valid transition.

## Tuner States

- `idle`: tuner has not started.
- `requestingPermission`: waiting for microphone permission.
- `preparing`: native input is being configured.
- `listening-no-input`: no usable frame or level below threshold.
- `listening-unstable`: pitch exists but confidence is below the stable threshold.
- `listening-stable`: note and cents can be displayed.
- `interrupted`: audio input is unavailable temporarily.
- `denied`: permission is denied or blocked.
- `error`: preparation or stream failure.

## Permission States

Each permission is `unknown`, `requesting`, `granted`, `denied`, or `blocked`. Denied can be requested again if the platform allows it. Blocked provides an open-settings action and does not repeat the system prompt.
