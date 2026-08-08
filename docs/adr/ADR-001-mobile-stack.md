# ADR-001: Mobile Stack

- Status: Accepted
- Date: 2026-08-04
- Decision owners: Codex architecture, Human product owner

## Context

Hanmadi needs a React Native mobile application with strict TypeScript, real iOS and Android native code, type-safe navigation, local-first operation, and replaceable screen implementations. Expo Go cannot load the required custom audio and tuner Turbo Modules, so it cannot verify the product's audio behavior.

## Decision

Use Expo SDK 57 Prebuild with Custom Development Builds on React Native 0.86.2 New Architecture. Keep the repository as npm workspaces with `apps/mobile` and framework-independent packages. Use React Navigation 7 with explicit route-param types and feature-scoped Zustand 5 vanilla store factories.

The committed native projects produced by Prebuild are part of the product because custom Turbo Modules will live there. Expo Go is not a release verification target.

### Amendment (2026-08-07)

Expo Go is allowed as a UI and flow preview path (`npm run start:go`). It is not a supported product runtime.

Availability caveat measured on 2026-08-07: the App Store Expo Go is 54.0.2 and only loads SDK 54 projects, so this SDK 57 repository cannot run in iOS Expo Go at all. The preview path is therefore Android Expo Go (when its store build reaches SDK 57) or `npm run web`. iOS previews without Xcode require an EAS development build. The app already degrades honestly there: `TurboModuleRegistry.get()` returns `null` for `HanmadiMetronome` and `HanmadiTuner`, so audio surfaces as `unavailable` instead of falling back to mocks. Every remaining dependency ships inside the Expo Go client, and both platform bundles build under `expo start --go`.

Audio latency, accumulated timing error, interruption behavior, and real permission flows are verified only on a Custom Development Build.

## Alternatives

- React Native Community CLI provides maximum native control but adds manual platform configuration that Prebuild can generate consistently.
- Expo Router provides convenient file-based routing, but ties route identity to replaceable screen files. Explicit React Navigation route contracts better protect the Antigravity handoff.
- A single global Zustand store is simpler initially but couples drafts, persisted data, playback, tuner, and permissions.

## Consequences

- Native-compatible dependency upgrades must be checked against the installed Expo SDK map.
- Prebuild output must be reviewed when Expo config changes.
- Navigation names and parameter types are architecture contracts.
- Antigravity may replace screen rendering but not route contracts or application ViewModels without an architecture change request.
