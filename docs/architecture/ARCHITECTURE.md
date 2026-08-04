# Architecture

## System Shape

```text
React Native screens and replaceable components
                    |
          ViewModels and selectors
                    |
  feature-scoped application stores and ports
          |                       |
  domain pure functions     infrastructure adapters
                                  |
                 SQLite / MMKV / Turbo Modules
```

## Dependency Rule

`packages/domain` depends on no workspace package. `packages/audio-contracts` depends on no React Native API. `packages/design-tokens` contains TypeScript schemas and Props only. `apps/mobile/src/application` may depend on domain and audio contracts but not infrastructure. `apps/mobile/src/infrastructure` implements application ports. Screens call ViewModels or injected actions and never open SQLite or Turbo Modules directly.

## Repository Layout

```text
apps/mobile
├── src/application       state, use cases, ports
├── src/infrastructure    SQLite, MMKV, permission, image adapters
├── src/native            Turbo specs and native/mock adapters
├── src/navigation        typed route contracts
├── src/features          screen skeletons and ViewModels
├── src/components        replaceable primitive implementations
├── ios                   generated native project and iOS modules
└── android               generated native project and Android modules

packages/domain           rhythm and card business rules
packages/audio-contracts  metronome/tuner contracts and deterministic mocks
packages/design-tokens    semantic token and component prop schemas
packages/test-utils       fixtures and reusable in-memory test tools
```

## Runtime Composition

The app composition root chooses production adapters in a native development/release build and deterministic adapters only in explicit mock preview/test configuration. Missing production native modules fail with an unavailable state; they never silently fall back to simulated timing.

## Ownership Boundaries

- Codex owns domain, application, infrastructure, native boundaries, ADRs, and architecture documents.
- Antigravity owns final screen markup, components, design-system implementation, accessibility polish, and interaction details within the published contracts.
- Claude reviews invariants, migrations, lifecycle behavior, performance, privacy, test gaps, and safe refactoring.

## Success Boundary

TypeScript mocks prove API and state behavior. They do not prove audio latency, accumulated timing error, microphone quality, image-crop quality, or background policy. Those claims require platform implementations and native/device evidence.

