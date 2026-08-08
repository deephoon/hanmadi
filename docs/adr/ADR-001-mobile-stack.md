# ADR-001: Mobile Stack

- Status: Accepted
- Date: 2026-08-04
- Decision owners: Codex architecture, Human product owner

## Context

Hanmadi needs a React Native mobile application with strict TypeScript, real iOS and Android native code, type-safe navigation, local-first operation, and replaceable screen implementations. Expo Go cannot load the required custom audio and tuner Turbo Modules, so it cannot verify the product's audio behavior.

## Decision

Use Expo SDK 54 Prebuild with Custom Development Builds on React Native 0.81.5 New Architecture. Keep the repository as npm workspaces with `apps/mobile` and framework-independent packages. Use React Navigation 7 with explicit route-param types and feature-scoped Zustand 5 vanilla store factories.

The committed native projects produced by Prebuild are part of the product because custom Turbo Modules will live there. Expo Go is not a release verification target.

### Amendment 1 (2026-08-07): Expo Go as a preview path

Expo Go is allowed as a UI and flow preview path (`npm run start:go`). It is not a supported product runtime. The app degrades honestly there: `TurboModuleRegistry.get()` returns `null` for `HanmadiMetronome` and `HanmadiTuner`, so audio surfaces as `unavailable` instead of falling back to mocks.

Audio latency, accumulated timing error, interruption behavior, and real permission flows are verified only on a Custom Development Build.

### Amendment 2 (2026-08-08): SDK 57 → SDK 54

The original decision pinned SDK 57 / React Native 0.86.2. Measured on 2026-08-07, the App Store Expo Go is **54.0.2 and loads SDK 54 projects only** — the SDK 57 client listed in Expo's version map is not published to the App Store. An SDK 57 repository therefore cannot open in iOS Expo Go at all, which removed the only zero-toolchain way to run the product on an iPhone.

The product owner chose device reachability over staying on the newest SDK, so the stack moves down one supported step:

| Package                          | Was    | Now     |
| -------------------------------- | ------ | ------- |
| `expo`                           | 57.0.9 | 54.0.36 |
| `react-native`                   | 0.86.2 | 0.81.5  |
| `react`                          | 19.2.3 | 19.1.0  |
| `expo-sqlite`                    | 17.x   | 16.x    |
| `expo-file-system`               | 57.x   | 19.x    |
| `expo-audio`                     | 57.x   | 1.1.x   |
| `react-native-reanimated`        | 4.5.1  | 4.1.x   |
| `react-native-gesture-handler`   | 2.32.x | 2.28.x  |
| `react-native-screens`           | 4.26.x | 4.16.x  |
| `react-native-safe-area-context` | 5.7.x  | 5.6.x   |

Consequences accepted with this change:

- `ios/` and `android/` were regenerated with `expo prebuild --clean`. No hand-written native code existed yet, so nothing was lost. `README_NATIVE.md` in both directories was restored after the regeneration.
- Root `package.json` carries `overrides` for `react-native`, `react`, and `react-dom`. Without them npm hoisted a second React Native copy to satisfy `@expo/vector-icons` and React Navigation peers.
- `eslint-config-expo` moved to `~10.0.0` (the SDK 54 line). `@react-native/jest-preset` was dropped — no release exists for the 0.81 line and `jest-expo` supplies the preset.
- `createExpoImageAssetStore` no longer passes `{ overwrite: true }` to `File.copy`; expo-file-system 19 has no such option, so an existing destination is deleted first.
- The move must be re-evaluated when iOS Expo Go publishes a newer SDK. Returning to SDK 57 is a straight inverse of this table.

## Alternatives

- React Native Community CLI provides maximum native control but adds manual platform configuration that Prebuild can generate consistently.
- Expo Router provides convenient file-based routing, but ties route identity to replaceable screen files. Explicit React Navigation route contracts better protect the Antigravity handoff.
- A single global Zustand store is simpler initially but couples drafts, persisted data, playback, tuner, and permissions.

## Consequences

- Native-compatible dependency upgrades must be checked against the installed Expo SDK map.
- Prebuild output must be reviewed when Expo config changes.
- Navigation names and parameter types are architecture contracts.
- Antigravity may replace screen rendering but not route contracts or application ViewModels without an architecture change request.
