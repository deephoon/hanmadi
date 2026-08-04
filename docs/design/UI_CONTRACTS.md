# UI Contracts

## Purpose

This document defines the boundary Antigravity implements. It intentionally does not select final colors, typography values, shadows, illustrations, layout density, or animation choreography.

## Immutable Architecture Contracts

- Screen route names and route parameter types
- ViewModel data and action shapes
- Domain function inputs and outputs
- Measure capacity and validation results
- Repository and native module interfaces
- Beat callbacks as display-only telemetry
- Permission, interruption, playback, and tuner state meanings

Visual implementations may adapt these contracts but cannot move business rules into components.

## Token Schema

`@hanmadi/design-tokens` exports `DesignTokens` with these groups:

- `colors`: semantic background, content, action, border, status, and overlay roles
- `typography`: display, title, body, label, and numeric roles
- `spacing`: a bounded scale from none through xxl
- `radius`: none, small, medium, large, and full
- `shadow`: none, surface, and overlay
- `motion`: duration, easing, and reduced-motion duration
- `iconSize`: small, medium, and large
- `touchTarget`: minimum and comfortable sizes
- `zIndex`: base, sticky, overlay, modal, and toast

Theme implementations must provide light and dark color values. Interactive implementations must render pressed, disabled, and loading states. Status implementations must distinguish info, success, warning, and error without relying on color alone. Mobile has no required hover state.

## Component Contracts

| Contract                | Responsibility                                     | Must not own                         |
| ----------------------- | -------------------------------------------------- | ------------------------------------ |
| `AppButtonProps`        | labeled primary/secondary/destructive/quiet action | navigation or business validation    |
| `IconButtonProps`       | accessible icon-only action                        | hidden unlabeled actions             |
| `BottomNavigationProps` | render and select root destinations                | construct navigators                 |
| `BottomSheetProps`      | modal presentation and dismissal                   | feature state persistence            |
| `SegmentedControlProps` | choose one typed option                            | domain enum conversion               |
| `NumberStepperProps`    | bounded numeric interaction                        | silently clamp invalid domain values |
| `TempoDisplayProps`     | show BPM                                           | schedule or update audio directly    |
| `BeatIndicatorProps`    | visualize native beat telemetry                    | generate the next beat               |
| `RhythmTokenProps`      | render/select a note or rest token                 | mutate rhythm arrays                 |
| `RhythmTimelineProps`   | present token positions and emit user intent       | validate collisions or capacity      |
| `StatusBannerProps`     | show semantic status and optional recovery         | decide recovery policy               |
| `PermissionStateProps`  | explain and invoke permission recovery             | request on render                    |
| `EmptyStateProps`       | empty collection/action presentation               | query repositories                   |
| `ErrorStateProps`       | error and retry presentation                       | swallow errors                       |
| `LoadingStateProps`     | accessible progress presentation                   | start async work                     |

## Interaction and Accessibility

- Drag and drop always has a tap-based alternative.
- Icon-only controls require an accessibility label.
- All interactive controls meet the `touchTarget.minimum` token.
- Loading disables duplicate submission while preserving the button label context.
- Reduced-motion settings replace movement with immediate or non-spatial feedback.
- Beat visuals can drop telemetry frames without affecting audio.
- Error and permission states expose the recovery action supplied by their ViewModel.

## Change Process

Antigravity records contract limitations in `docs/handoff/ANTIGRAVITY_ISSUES.md`. Contract changes require Codex review and, when architecture behavior changes, an ADR or architecture change request.
