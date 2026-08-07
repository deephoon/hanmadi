# Hanmadi Foundation Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a runnable, contract-first React Native foundation for Hanmadi with tested rhythm domain logic, isolated state and persistence, deterministic native audio mocks, typed navigation, CI, and handoff documents.

**Architecture:** An npm-workspaces monorepo keeps framework-free domain and audio contracts outside the Expo Prebuild mobile application. The mobile app uses typed React Navigation, feature-scoped Zustand stores, SQLite/MMKV adapters behind ports, and Turbo Module specs whose deterministic mocks make the application testable before the native schedulers and pitch detector are complete.

**Tech Stack:** Expo SDK 57, React Native 0.86.2 New Architecture, React 19.2.3, TypeScript 6 strict, React Navigation 7, Zustand 5, expo-sqlite 57, react-native-mmkv 4, Vitest 4, React Native Testing Library, ESLint, npm workspaces, GitHub Actions.

## Global Constraints

- Use Custom Development Builds and Prebuild; do not target Expo Go as the runtime.
- Use integer ticks with a whole note equal to 960 ticks.
- Never schedule metronome audio from JavaScript timers.
- Keep UI visual styling intentionally minimal and replaceable.
- Do not add authentication, servers, automatic score recognition, or non-MVP features.
- Mark native scheduler, scanner, and pitch detector stubs as incomplete in code and documentation.
- Preserve `docs/GITHUB_WORKFLOW_RULES.md` ownership and branch rules.
- Execute inline in this session because the repository instructions prohibit subagent delegation.

---

### Task 1: Reproducible Monorepo and Expo Environment

**Files:**

- Create: `.gitignore`
- Create: `.nvmrc`
- Create: `package.json`
- Create: `tsconfig.base.json`
- Create: `eslint.config.mjs`
- Create: `apps/mobile/package.json`
- Create: `apps/mobile/app.json`
- Create: `apps/mobile/index.ts`
- Create: `apps/mobile/App.tsx`
- Create: `apps/mobile/tsconfig.json`
- Create: `packages/domain/package.json`
- Create: `packages/audio-contracts/package.json`
- Create: `packages/design-tokens/package.json`
- Create: `packages/test-utils/package.json`
- Generate: `package-lock.json`

**Interfaces:**

- Consumes: Expo SDK 57 official blank TypeScript template versions.
- Produces: root scripts `lint`, `typecheck`, `test`, `test:ui`, `build`, `prebuild`; workspace imports `@hanmadi/domain`, `@hanmadi/audio-contracts`, `@hanmadi/design-tokens`, and `@hanmadi/test-utils`.

- [ ] **Step 1: Add workspace manifests and strict compiler configuration**

```json
{
  "private": true,
  "workspaces": ["apps/*", "packages/*"],
  "engines": { "node": ">=22 <23" },
  "scripts": {
    "lint": "eslint .",
    "typecheck": "tsc -b --pretty false",
    "test": "vitest run",
    "test:ui": "vitest run apps/mobile/src --config apps/mobile/vitest.config.ts",
    "build": "npm run typecheck && npx expo export --platform web --output-dir dist-validation --clear",
    "prebuild": "npm --workspace @hanmadi/mobile run prebuild"
  }
}
```

- [ ] **Step 2: Configure the Expo app for New Architecture and development builds**

Set `newArchEnabled: true`, iOS bundle identifier `com.deephoon.hanmadi`, Android package `com.deephoon.hanmadi`, and plugins for `expo-dev-client`, `expo-sqlite`, and `react-native-mmkv` where required by their official config.

- [ ] **Step 3: Install exact compatible dependencies**

Run: `npm install`
Expected: one root `package-lock.json`, no workspace resolution errors.

- [ ] **Step 4: Verify environment configuration**

Run: `npm exec expo config --workspace @hanmadi/mobile -- --type public`
Expected: Expo config resolves with `newArchEnabled` set to `true`.

- [ ] **Step 5: Commit**

```bash
git add .gitignore .nvmrc package.json package-lock.json tsconfig.base.json eslint.config.mjs apps/mobile packages
git commit -m "chore(build): initialize Expo workspace"
```

### Task 2: Architecture Decisions and Product Documents

**Files:**

- Create: `docs/product/PRD.md`
- Create: `docs/architecture/ARCHITECTURE.md`
- Create: `docs/architecture/DATA_FLOW.md`
- Create: `docs/architecture/NATIVE_MODULES.md`
- Create: `docs/architecture/STATE_MODEL.md`
- Create: `docs/adr/ADR-001-mobile-stack.md`
- Create: `docs/adr/ADR-002-audio-engine.md`
- Create: `docs/adr/ADR-003-local-storage.md`
- Create: `docs/adr/ADR-004-rhythm-tick-model.md`

**Interfaces:**

- Consumes: accepted foundation design and `concept.md`.
- Produces: accepted framework, navigation, audio clock, storage, and tick-model decisions used by all code tasks.

- [ ] **Step 1: Record the four ADRs with context, decision, alternatives, consequences, and status `Accepted`**

ADR-001 chooses Expo Prebuild, Custom Development Build, React Navigation, npm workspaces, strict TypeScript, and New Architecture. ADR-002 chooses AVAudioEngine/AVAudioPlayerNode and Oboe with native device/sample time. ADR-003 chooses SQLite for cards/files-by-URI and MMKV for small settings. ADR-004 fixes whole-note resolution at 960 ticks and half-open event intervals.

- [ ] **Step 2: Document the application and error flows**

Document `Capture -> Crop -> Measure Setup -> Rhythm Editor -> Practice Player -> Local Save` and every required permission, crop, measure, audio, route-change, interruption, tuner-confidence, and storage error branch.

- [ ] **Step 3: Cross-check documents against the accepted design**

Run: `rg -n "setInterval|automatic score recognition|Expo Go" docs/architecture docs/adr`
Expected: JavaScript scheduling and OMR appear only as prohibited/out-of-scope behavior; Expo Go appears only as unsupported.

- [ ] **Step 4: Commit**

```bash
git add docs/product docs/architecture docs/adr
git commit -m "docs(architecture): define mobile foundation decisions"
```

### Task 3: Tick-Based Rhythm Domain with TDD

**Files:**

- Create: `packages/domain/src/types.ts`
- Create: `packages/domain/src/timeSignature.ts`
- Create: `packages/domain/src/validation.ts`
- Create: `packages/domain/src/editing.ts`
- Create: `packages/domain/src/beats.ts`
- Create: `packages/domain/src/index.ts`
- Test: `packages/domain/src/domain.test.ts`
- Create: `packages/domain/vitest.config.ts`
- Create: `packages/domain/tsconfig.json`

**Interfaces:**

- Produces: `calculateMeasureCapacity`, `validateMeasure`, `calculateRemainingTicks`, `insertRhythmEvent`, `moveRhythmEvent`, `resizeRhythmEvent`, `fillRemainingWithRest`, `normalizeRhythmEvents`, `calculateBeatPositions`, and `calculateCountLabels`.
- Produces: immutable `MeasureCard`, `RhythmEvent`, `TimeSignature`, `TuningProfile`, and `PracticeSettings` types.

- [ ] **Step 1: Write failing tests for measure arithmetic and invalid signatures**

```ts
it("returns 960 ticks for a 4/4 measure", () => {
  expect(calculateMeasureCapacity({ numerator: 4, denominator: 4 })).toBe(960);
});

it("returns 720 ticks for a 6/8 measure", () => {
  expect(calculateMeasureCapacity({ numerator: 6, denominator: 8 })).toBe(720);
});

it("rejects a denominator outside 2, 4, 8, or 16", () => {
  expect(() =>
    calculateMeasureCapacity({ numerator: 4, denominator: 3 }),
  ).toThrow();
});
```

- [ ] **Step 2: Run the domain tests and confirm the expected missing-module failure**

Run: `npm test -- --project domain`
Expected: FAIL because the domain functions are not implemented.

- [ ] **Step 3: Implement immutable types and measure arithmetic**

Use `ticksPerBeat = 960 / denominator` and `totalMeasureTicks = numerator * ticksPerBeat`. Reject non-integer, non-positive values and unsupported denominators.

- [ ] **Step 4: Add failing validation tests**

Cover four quarter notes in 4/4, five quarter notes rejected, mixed notes and rests, incomplete remaining ticks, overlaps, duplicate ids, and events outside the measure.

- [ ] **Step 5: Implement validation and remaining-tick calculation**

Return a discriminated result containing `status: 'valid' | 'incomplete' | 'overflow' | 'overlap' | 'invalid'`, capacity, occupied ticks, remaining ticks, and issues.

- [ ] **Step 6: Add failing editing-operation tests**

Cover insert, collision rejection during move, resize overflow, normalization, and automatic rest filling across gaps.

- [ ] **Step 7: Implement editing operations with immutable result objects**

Each operation returns `{ ok: true, events }` or `{ ok: false, reason, events }`; failed operations preserve the original event list.

- [ ] **Step 8: Add and implement beat-position and count-label tests**

Verify 4/4 numeric labels and 6/8 subdivision labels without using floating-point time.

- [ ] **Step 9: Run domain tests and typecheck**

Run: `npm test -- --project domain && npm run typecheck`
Expected: all domain cases pass and TypeScript reports zero errors.

- [ ] **Step 10: Commit**

```bash
git add packages/domain
git commit -m "feat(domain): add tick-based rhythm model"
```

### Task 4: Native Audio and Tuner Contracts with Deterministic Mocks

**Files:**

- Create: `packages/audio-contracts/src/types.ts`
- Create: `packages/audio-contracts/src/NativeMetronome.ts`
- Create: `packages/audio-contracts/src/NativeTuner.ts`
- Create: `packages/audio-contracts/src/MockNativeMetronome.ts`
- Create: `packages/audio-contracts/src/MockNativeTuner.ts`
- Create: `packages/audio-contracts/src/index.ts`
- Test: `packages/audio-contracts/src/audioContracts.test.ts`
- Create: `packages/audio-contracts/vitest.config.ts`
- Create: `packages/audio-contracts/tsconfig.json`

**Interfaces:**

- Produces: the requested `NativeMetronome` and `NativeTuner` APIs plus `PlaybackState`, `PitchSample`, `AudioInterruption`, and disposable `Subscription` contracts.
- Produces: deterministic mocks controlled through explicit test methods, with no timers.

- [ ] **Step 1: Write failing lifecycle and validation tests**

Test prepare-before-start, BPM range 30 through 300, pause/resume/stop transitions, listener removal, background suspend, route change, and interruption begin/end.

- [ ] **Step 2: Confirm tests fail because mock implementations are missing**

Run: `npm test -- --project audio-contracts`
Expected: FAIL on missing exports.

- [ ] **Step 3: Implement contracts and synchronous deterministic state machines**

Mocks update state only when their methods or test-control methods are invoked. They never call `setInterval`, `setTimeout`, `requestAnimationFrame`, or a playback API.

- [ ] **Step 4: Verify listener disposal and interruption recovery**

Run: `npm test -- --project audio-contracts`
Expected: all lifecycle and listener cases pass.

- [ ] **Step 5: Commit**

```bash
git add packages/audio-contracts
git commit -m "feat(audio): define native contracts and mocks"
```

### Task 5: Application State and Persistence Ports with TDD

**Files:**

- Create: `apps/mobile/src/application/flow/createPracticeFlowStore.ts`
- Create: `apps/mobile/src/application/editor/createRhythmEditorStore.ts`
- Create: `apps/mobile/src/application/playback/createPlaybackStore.ts`
- Create: `apps/mobile/src/application/tuner/createTunerStore.ts`
- Create: `apps/mobile/src/application/permissions/createPermissionStore.ts`
- Create: `apps/mobile/src/application/audio/createInterruptionStore.ts`
- Create: `apps/mobile/src/application/repositories/MeasureCardRepository.ts`
- Create: `apps/mobile/src/application/settings/SettingsStore.ts`
- Create: `apps/mobile/src/infrastructure/storage/InMemoryMeasureCardRepository.ts`
- Create: `apps/mobile/src/infrastructure/storage/SqliteMeasureCardRepository.ts`
- Create: `apps/mobile/src/infrastructure/settings/InMemorySettingsStore.ts`
- Create: `apps/mobile/src/infrastructure/settings/MmkvSettingsStore.ts`
- Test: `apps/mobile/src/application/applicationState.test.ts`
- Test: `apps/mobile/src/infrastructure/storage/storage.test.ts`

**Interfaces:**

- Produces: independent stores for flow, editor, playback, tuner, permissions, and interruptions.
- Produces: `MeasureCardRepository` methods `list`, `getById`, `save`, and `remove`; `SettingsStore` methods `get`, `set`, and `remove`.

- [ ] **Step 1: Write failing state-separation tests**

Cover capture-to-setup transfer, editor draft isolation from persisted cards, audio initialization error, denied permissions with recovery state, and no-input tuner state.

- [ ] **Step 2: Confirm the state tests fail on missing stores**

Run: `npm run test:ui -- applicationState.test.ts`
Expected: FAIL because stores are not implemented.

- [ ] **Step 3: Implement vanilla Zustand store factories**

Use `createStore` so every test and preview creates isolated state. Keep transient UI values out of these stores and never store visual beat telemetry globally.

- [ ] **Step 4: Write failing repository contract tests**

The same suite verifies in-memory and SQLite adapters: save/get round trip, immutable draft separation, atomic rhythm-event replacement, missing id, and storage-full error mapping.

- [ ] **Step 5: Implement ports, in-memory adapters, schema, and settings adapter**

SQLite uses transactions and a versioned migration table. MMKV stores only small scalar settings and does not store cards or image bytes.

- [ ] **Step 6: Run focused tests and typecheck**

Run: `npm run test:ui -- applicationState.test.ts storage.test.ts && npm run typecheck`
Expected: focused tests pass with zero TypeScript errors.

- [ ] **Step 7: Commit**

```bash
git add apps/mobile/src/application apps/mobile/src/infrastructure
git commit -m "feat(storage): isolate app state and repositories"
```

### Task 6: Design Token and Base Component Contracts

**Files:**

- Create: `packages/design-tokens/src/tokens.ts`
- Create: `packages/design-tokens/src/components.ts`
- Create: `packages/design-tokens/src/index.ts`
- Create: `packages/design-tokens/tsconfig.json`
- Create: `docs/design/UI_CONTRACTS.md`

**Interfaces:**

- Produces token groups: `colors`, `typography`, `spacing`, `radius`, `shadow`, `motion`, `iconSize`, `touchTarget`, and `zIndex`.
- Produces props for AppButton, IconButton, BottomNavigation, BottomSheet, SegmentedControl, NumberStepper, TempoDisplay, BeatIndicator, RhythmToken, RhythmTimeline, StatusBanner, PermissionState, EmptyState, ErrorState, and LoadingState.

- [ ] **Step 1: Define semantic schema types without choosing final visual values**

Every interactive contract includes disabled/loading/accessibility fields; status contracts include success, warning, and error semantics. Hover is omitted because mobile touch is primary; pressed and disabled states remain explicit.

- [ ] **Step 2: Typecheck consumer examples**

Run: `npm run typecheck`
Expected: screen skeletons can import contract types without importing a component implementation.

- [ ] **Step 3: Commit**

```bash
git add packages/design-tokens docs/design/UI_CONTRACTS.md
git commit -m "feat(design-system): define replaceable UI contracts"
```

### Task 7: Typed Navigation, Screen Skeletons, and ViewModels

**Files:**

- Create: `apps/mobile/src/navigation/types.ts`
- Create: `apps/mobile/src/navigation/RootNavigator.tsx`
- Create: `apps/mobile/src/features/practice/PracticeHomeScreen.tsx`
- Create: `apps/mobile/src/features/capture/ScoreCaptureScreen.tsx`
- Create: `apps/mobile/src/features/crop/ScoreCropScreen.tsx`
- Create: `apps/mobile/src/features/setup/MeasureSetupScreen.tsx`
- Create: `apps/mobile/src/features/editor/RhythmEditorScreen.tsx`
- Create: `apps/mobile/src/features/player/PracticePlayerScreen.tsx`
- Create: `apps/mobile/src/features/metronome/MetronomeScreen.tsx`
- Create: `apps/mobile/src/features/tuner/TunerScreen.tsx`
- Create: `apps/mobile/src/features/library/MeasureLibraryScreen.tsx`
- Create: `apps/mobile/src/features/settings/SettingsScreen.tsx`
- Create: one `viewModel.ts` beside each feature screen.
- Create: `apps/mobile/src/components/primitives.tsx`
- Test: `apps/mobile/src/navigation/navigation.test.tsx`
- Test: `apps/mobile/src/features/screens.test.tsx`

**Interfaces:**

- Produces: three typed root tabs and a typed practice stack containing all ten requested screens.
- Produces: screen ViewModels with explicit data, status, and action shapes.

- [ ] **Step 1: Write failing navigation and state-rendering tests**

Verify all screens resolve, Capture passes image metadata to Crop and Setup through flow actions, incomplete editor state exposes fill-rest, permission denial exposes recovery, playback error exposes retry, and tuner no-input exposes guidance.

- [ ] **Step 2: Confirm tests fail on missing navigator and screens**

Run: `npm run test:ui -- navigation.test.tsx screens.test.tsx`
Expected: FAIL on missing screen and navigator exports.

- [ ] **Step 3: Implement typed navigators, ViewModels, and plain React Native skeletons**

Use only core React Native visual primitives. Navigation callbacks call application actions; screens do not import SQLite, MMKV, or native modules directly.

- [ ] **Step 4: Run UI tests and strict typecheck**

Run: `npm run test:ui -- navigation.test.tsx screens.test.tsx && npm run typecheck`
Expected: navigation and screen-state tests pass with zero TypeScript errors.

- [ ] **Step 5: Commit**

```bash
git add apps/mobile/src/navigation apps/mobile/src/features apps/mobile/src/components apps/mobile/App.tsx
git commit -m "feat(navigation): add typed MVP screen skeletons"
```

### Task 8: Turbo Module Specs and Explicit Native Implementation Status

**Files:**

- Create: `apps/mobile/src/native/specs/NativeMetronome.ts`
- Create: `apps/mobile/src/native/specs/NativeTuner.ts`
- Create: `apps/mobile/src/native/adapters/createNativeAudioAdapters.ts`
- Create: `apps/mobile/src/native/adapters/createMockAudioAdapters.ts`
- Create: `apps/mobile/src/native/IMPLEMENTATION_STATUS.md`
- Create after Prebuild: `apps/mobile/ios/HanmadiMetronome/`
- Create after Prebuild: `apps/mobile/android/app/src/main/java/com/deephoon/hanmadi/audio/`
- Test: `apps/mobile/src/native/nativeAdapters.test.ts`

**Interfaces:**

- Consumes: `@hanmadi/audio-contracts` interfaces.
- Produces: Codegen-compatible Turbo Module specs and an environment-selected adapter factory.

- [ ] **Step 1: Write failing adapter-boundary tests**

Verify development preview selects deterministic mocks, production selection fails explicitly when a native module is unavailable, and beat events cannot be passed back into scheduler methods.

- [ ] **Step 2: Add Codegen specs and adapter factories**

Turbo Module specs expose lifecycle and configuration operations only. Native beat/pitch event payloads include device/sample timestamps and sequence numbers for visualization.

- [ ] **Step 3: Generate native projects**

Run: `npm run prebuild -- --clean`
Expected: `apps/mobile/ios` and `apps/mobile/android` are generated with New Architecture enabled.

- [ ] **Step 4: Add registration skeletons without simulated playback**

iOS skeleton documents AVAudioSession/AVAudioEngine ownership; Android skeleton documents Oboe stream and sample-frame clock ownership. Unimplemented start operations fail explicitly rather than playing with JavaScript timers.

- [ ] **Step 5: Run contract tests and scan for forbidden scheduling**

Run: `npm run test:ui -- nativeAdapters.test.ts && rg -n "setInterval|setTimeout.*play|requestAnimationFrame.*play" apps/mobile packages`
Expected: tests pass and the scan returns no audio scheduling implementation.

- [ ] **Step 6: Commit**

```bash
git add apps/mobile/src/native apps/mobile/ios apps/mobile/android apps/mobile/app.json apps/mobile/package.json
git commit -m "feat(native): scaffold Turbo audio boundaries"
```

### Task 9: CI, Preview, Handoff, and Review Boundaries

**Files:**

- Create: `.github/workflows/ci.yml`
- Create: `.github/pull_request_template.md`
- Create: `.github/CODEOWNERS`
- Create: `.github/ISSUE_TEMPLATE/feature.yml`
- Create: `.github/ISSUE_TEMPLATE/bug.yml`
- Create: `docs/handoff/CODEX_TO_ANTIGRAVITY.md`
- Create: `docs/handoff/ANTIGRAVITY_ISSUES.md`
- Create: `docs/review/ARCHITECTURE_CHANGE_REQUESTS.md`
- Create: `README.md` updates

**Interfaces:**

- Produces: mock preview command, ownership rules, required CI jobs, and exact Antigravity/Claude handoff boundaries.

- [ ] **Step 1: Add CI jobs**

CI installs with `npm ci`, then runs lint, typecheck, unit tests, UI tests, Expo export validation, Android debug validation, and iOS simulator validation on appropriate runners. Native jobs report real failures and are not marked successful through conditional skips.

- [ ] **Step 2: Write Antigravity handoff**

List immutable contracts, replaceable UI areas, per-screen Props and states, mock/preview commands, constraints, incomplete native functions, and `docs/handoff/ANTIGRAVITY_ISSUES.md` as the structural issue log.

- [ ] **Step 3: Write Claude review boundary and repository setup templates**

Document high-risk review targets: tick invariants, SQLite migration/atomicity, native lifecycle, interruption recovery, route typing, permissions, data-loss paths, and false-completion risk around mocks.

- [ ] **Step 4: Commit**

```bash
git add .github README.md docs/handoff docs/review
git commit -m "ci(workflow): add validation and handoff contracts"
```

### Task 10: Full Verification and Evidence

**Files:**

- Modify only files directly responsible for failures found by the commands below.

**Interfaces:**

- Consumes: every preceding deliverable.
- Produces: fresh evidence for completion and a precise list of environment-blocked validations.

- [ ] **Step 1: Inspect final scope**

Run: `git status --short && git diff origin/main --stat && git diff origin/main --check`
Expected: only task-owned files, no whitespace errors, no unknown generated output.

- [ ] **Step 2: Run static and unit validation**

Run: `npm run lint && npm run typecheck && npm test && npm run test:ui`
Expected: every command exits zero with no ignored failures.

- [ ] **Step 3: Run build validation**

Run: `npm run build`
Expected: Expo export validation exits zero. Run platform-native validations if Xcode and Java are installed; otherwise report the exact missing toolchain output as unverified.

- [ ] **Step 4: Audit requirements and forbidden behavior**

Run: `rg -n "setInterval|@ts-ignore|:\s*any\b|automatic.*recognition" apps packages docs`
Expected: no application timer scheduling, suppressed TypeScript errors, explicit `any`, or implemented OMR.

- [ ] **Step 5: Record final branch status**

Run: `git status --short && git log --oneline --decorate origin/main..HEAD`
Expected: a clean or explicitly explained worktree and logical Conventional Commits.
