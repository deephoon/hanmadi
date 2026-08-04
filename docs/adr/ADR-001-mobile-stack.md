# ADR-001: Mobile Stack

- Status: Accepted
- Date: 2026-08-04
- Decision owners: Codex architecture, Human product owner

## Context

Hanmadi needs a React Native mobile application with strict TypeScript, real iOS and Android native code, type-safe navigation, local-first operation, and replaceable screen implementations. Expo Go cannot load the required custom audio, tuner, and scanner modules.

## Decision

Use Expo SDK 57 Prebuild with Custom Development Builds on React Native 0.86.2 New Architecture. Keep the repository as npm workspaces with `apps/mobile` and framework-independent packages. Use React Navigation 7 with explicit route-param types and feature-scoped Zustand 5 vanilla store factories.

The committed native projects produced by Prebuild are part of the product because custom Turbo Modules will live there. Expo Go is unsupported.

## Alternatives

- React Native Community CLI provides maximum native control but adds manual platform configuration that Prebuild can generate consistently.
- Expo Router provides convenient file-based routing, but ties route identity to replaceable screen files. Explicit React Navigation route contracts better protect the Antigravity handoff.
- A single global Zustand store is simpler initially but couples drafts, persisted data, playback, tuner, and permissions.

## Consequences

- Native-compatible dependency upgrades must be checked against the installed Expo SDK map.
- Prebuild output must be reviewed when Expo config changes.
- Navigation names and parameter types are architecture contracts.
- Antigravity may replace screen rendering but not route contracts or application ViewModels without an architecture change request.

