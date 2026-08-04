# ADR-004: Integer Rhythm Tick Model

- Status: Accepted
- Date: 2026-08-04
- Decision owners: Codex architecture, Human product owner

## Context

Measure validation, editing, and playback patterns require exact musical duration arithmetic. Floating-point seconds vary with BPM and accumulate comparison errors.

## Decision

Represent a whole note as 960 integer ticks:

| Value     | Ticks |
| --------- | ----: |
| Whole     |   960 |
| Half      |   480 |
| Quarter   |   240 |
| Eighth    |   120 |
| Sixteenth |    60 |

For a supported denominator `d`, `ticksPerBeat = 960 / d`; measure capacity is `numerator * ticksPerBeat`. Supported denominators are 2, 4, 8, and 16. Events occupy half-open intervals `[startTick, startTick + durationTicks)`.

Event ids are unique, ticks are non-negative integers, duration is a positive integer, and event intervals cannot overlap or exceed capacity. Domain editing functions return new arrays and never mutate the caller's values.

## Alternatives

- Floating-point seconds are rejected because tempo and duration are separate concerns and equality becomes unreliable.
- Fractions are exact but introduce more complexity than the requested MVP duration set.
- MIDI PPQ tied only to quarter notes is valid, but the whole-note 960 convention matches the product requirements directly.

## Consequences

- 6/8 capacity is 720 ticks.
- Tempo changes do not rewrite rhythm events.
- Future tuplets are supported only if their durations divide the chosen resolution exactly; expanding the resolution is a breaking data migration.
- Native schedulers translate ticks to sample positions from BPM and denominator at preparation/update boundaries.
