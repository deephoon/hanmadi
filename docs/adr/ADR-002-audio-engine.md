# ADR-002: Native Audio Engine and Clock

- Status: Accepted
- Date: 2026-08-04
- Decision owners: Codex architecture, Human product owner

## Context

Metronome clicks and rhythm playback cannot tolerate JavaScript event-loop jitter, background throttling, or UI render stalls. Pitch analysis also requires continuous native microphone input.

## Decision

Use AVAudioEngine with AVAudioPlayerNode on iOS. Use an Oboe-based C++ engine on Android. The device audio clock or rendered sample-frame position is the master clock. Native code schedules future buffers and owns pause, resume, route change, interruption, and background lifecycle behavior.

Expose typed Turbo Native Modules. Beat callbacks include a sequence number and native timestamp for UI visualization only. JavaScript must never use a beat callback to schedule the next click.

The tuner captures microphone samples natively and emits pitch, cents, level, and confidence samples. Low-confidence samples are a valid analysis state, not an exception.

### Amendment (2026-08-08): Expo device engine as an interim implementation

No Turbo Module exists yet, and iOS Expo Go cannot load one, so the product had no sound at all. An `expo-audio` engine now fills that gap (`apps/mobile/src/infrastructure/audio/ExpoAudioMetronome.ts`).

**The no-JavaScript-scheduling invariant holds.** One measure of clicks is rendered to a WAV file and handed to the native player with `loop = true`; the player repeats it from the audio clock. JavaScript never schedules a click.

Every tempo is rendered exactly. The first implementation rendered a nearby anchor tempo and resampled it with `setPlaybackRate`, which failed on device: iOS resets a looping player's rate to 1.0 when the item restarts, so only the six anchor tempos were ever audible. A tempo change now re-renders the measure and swaps the file, coalescing repeated changes for 200ms so a held stepper renders once. The swap restarts the loop; that is a deliberate trade for a tempo that is always correct.

The only timer in this path polls `player.currentTime` at 30Hz to drive the beat indicator. It is display-only, matching the existing `STATE_MODEL.md` rule that beat telemetry never schedules audio.

Looping is not used. expo-audio restarts a looping item from an `AVPlayerItemDidPlayToEndTime` notification (`expo-audio/ios/AudioPlayer.swift:270-282`), and that round trip is audible at every loop point. Instead the buffer holds several measures (at least six seconds) and two players hand over to each other, with the next handover always booked from the audio clock so a late timer costs one boundary instead of shifting every later one.

Boundaries of this engine, stated plainly:

- A handover happens every few seconds and still costs a few tens of milliseconds in the worst case. Sample-accurate timing needs the native engine below.
- Interruptions, route changes, and background policy are whatever `expo-audio` does; the engine does not own them.
- The tuner has no counterpart. `UnavailableNativeTuner` reports unavailability rather than faking analysis.
- Screens label the active engine (`engineNotice` in `apps/mobile/src/features/audioMessages.ts`), so the device engine is never mistaken for the native one.

The native AVAudioEngine/Oboe decision above is unchanged and remains the target for release.

## Alternatives

- `setInterval` plus a JavaScript sound player is rejected because it cannot meet timing or background requirements.
- A cross-platform JavaScript DSP pipeline is rejected because microphone transfer and processing would contend with the JS thread.
- Platform audio APIs without a shared TypeScript contract are rejected because state and error behavior would diverge.

## Consequences

- Native unit and long-run timing tests are required before audio is production-ready.
- TypeScript deterministic mocks can validate lifecycle contracts but do not prove audio timing.
- AVAudioSession category, output-route changes, Bluetooth latency, Android performance modes, and interruptions are high-risk review areas.
- Until real engines exist, the application must label native playback and tuner analysis as unavailable outside mock preview mode.
