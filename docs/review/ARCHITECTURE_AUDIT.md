# Architecture Audit

기준 문서: `docs/architecture/ARCHITECTURE.md`, `DATA_FLOW.md`, `NATIVE_MODULES.md`, `STATE_MODEL.md`, `docs/adr/`

## 1. 의존성 방향

허용 방향: `UI → Application → Domain ← Infrastructure`

### 금지 항목 검사 결과

| 금지 사항                                  | 결과          | 근거                                                                                                                                 |
| ------------------------------------------ | ------------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| Domain이 React Native API 참조             | **통과**      | `packages/domain/src/*` 전체에 `react-native` import 0건. `package.json`에 RN 의존성 없음                                            |
| Domain이 Zustand store 참조                | **통과**      | `zustand` import 0건. 도메인은 순수 함수만 export                                                                                    |
| Screen이 SQLite 직접 호출                  | **통과**      | `expo-sqlite` import은 `infrastructure/storage/SqliteMeasureCardRepository.ts` 단 한 곳                                              |
| UI가 네이티브 오디오 모듈 직접 제어        | **통과**      | `TurboModuleRegistry` 참조는 `src/native/specs/*` 두 파일뿐. 화면에서 0건                                                            |
| Native callback이 전역 UI 상태를 과도 갱신 | **평가 불가** | 네이티브 구현 부재(AUD-001). 계약상 `BeatEvent`는 표시 전용이며 `DATA_FLOW.md`가 역방향 화살표를 금지함. 빈도 정책은 미정의(AUD-003) |
| Infrastructure 타입이 Domain으로 누출      | **통과**      | `SQLiteDatabase` 등 인프라 타입은 `infrastructure/` 밖으로 나가지 않음. 도메인은 인프라를 모름                                       |
| 디자인 컴포넌트가 비즈니스 로직 소유       | **부분 위반** | 아래 §1.1                                                                                                                            |

### 1.1 디자인 컴포넌트의 비즈니스 로직 (위반)

**`RhythmPalette.tsx:11-17` (P0, EDT-002)** — 컴포넌트가 음가별 tick 값(`4/2/1`)을 자체 상수로 소유한다. 이는 ADR-004가 정의한 도메인 상수이며, 게다가 값이 틀렸다. `UI_CONTRACTS.md`가 `RhythmTimelineProps`에 대해 "Must not own: validate collisions or capacity"를 명시한 것과 같은 정신의 위반이다.

**`RhythmEditorScreen.tsx:81-85` (P0, EDT-002)** — 화면이 `duration === 240` 분기로 도메인 판단을 수행한다.

**`RhythmEditorScreen.tsx:69` (P1, UI-003)** — `ticksPerBeat={240}` 하드코딩. 도메인이 계산해야 할 파생값을 UI가 재기술.

**`MetronomeScreen.tsx:48-50`, `PracticePlayerScreen.tsx:52-54` (P1, UI-002)** — `beatCount={4}`, `accentIndices={[0]}` 하드코딩. `calculateBeatPositions`의 책임을 UI가 상수로 대체.

**`TunerScreen.tsx:22-25` (P2)** — 화면이 status 문자열로부터 confidence 수치를 역산한다.

```tsx
const confidence =
  model.status === "listening-stable"
    ? 1
    : model.status === "listening-unstable"
      ? 0.5
      : 0;
```

`PitchSample.confidence`가 실제 값을 갖고 있음에도 ViewModel이 노출하지 않아 화면이 임의 값을 만들어냈다. 튜너 신뢰도 막대가 실제 신뢰도를 반영하지 않는다. → **Codex (ViewModel에 confidence 노출)**

## 2. 책임 분리

| 책임               | 명세상 소유자                 | 실제 위치                                        | 판정                 |
| ------------------ | ----------------------------- | ------------------------------------------------ | -------------------- |
| Measure validation | Domain                        | `packages/domain/src/validation.ts`              | **정상**             |
| 화면 입력 상태     | Feature / ViewModel           | ViewModel 타입은 정의됨, 구현체는 preview mock뿐 | **미배선** (ARC-001) |
| 영구 저장          | Repository                    | `SqliteMeasureCardRepository`                    | **정상** (미배선)    |
| 재생 명령          | Audio Service                 | `createNativeAudioAdapters.ts`                   | **정상** (미배선)    |
| 실제 타이밍        | Native Engine                 | **부재**                                         | **미구현** (AUD-001) |
| Tuner 분석         | Native / Audio Analysis Layer | **부재**                                         | **미구현** (AUD-001) |
| 게이지 표현        | UI                            | `TunerGauge.tsx`                                 | **정상**             |
| 권한 처리          | Permission Service            | `createPermissionStore.ts` — OS API 미연결       | **미구현** (SEC-001) |
| 이미지 처리        | Image Service                 | `ImageWorkflowGateway` — mock 구현만             | **미구현** (IMG-001) |

## 3. 계층 통합 상태

```
UI 층 (완성)          ────────╳────────  Application 층 (완성, 미참조)
apps/mobile/src/features        │        apps/mobile/src/application
apps/mobile/src/components      │        apps/mobile/src/infrastructure
                                │        apps/mobile/src/native/adapters
                          배선 부재          packages/domain
                          (ARC-001)         packages/audio-contracts
                                                    │
                                              ────╳────
                                              네이티브 구현 부재
                                                (AUD-001)
```

두 층 모두 개별적으로는 문서에 부합하게 작성되어 있다. 문제는 **연결이 없다**는 것이며, 연결 시점에 다음 계약 불일치가 동시에 드러난다:

1. `CountMode` 열거형 (UX-001)
2. tick 단위 (EDT-002)
3. `ViewModel` 표면이 도메인 능력을 표현하지 못함 (EDT-001, UX-002)
4. `PitchSample.confidence` 미노출 (§1.1)

**권고**: 배선을 화면 단위로 진행하되, 각 화면 배선 시 위 계약 불일치를 함께 해소한다. 배선을 먼저 다 하고 계약을 나중에 고치면 `any` 캐스팅이 늘어난다.

## 4. Runtime Composition 검증

`ARCHITECTURE.md`는 다음을 요구한다:

> The app composition root chooses production adapters in a native development/release build and deterministic adapters only in explicit mock preview/test configuration. Missing production native modules fail with an unavailable state; they never silently fall back to simulated timing.

**최초 검수 시점**: composition root가 존재하지 않았다. `App.tsx`는 13줄이며 어떤 어댑터도 구성하지 않았고, `createAudioAdapters(options)`는 규칙을 정확히 구현했음에도 호출되지 않았다.

**RF-011 이후 (2026-08-06)**: `apps/mobile/src/app/`에 composition root를 도입해 이 규칙을 실제로 집행한다.

- `audioMode.ts` — `EXPO_PUBLIC_AUDIO_MODE`가 정확히 `"mock"`일 때만 결정적 어댑터를 선택한다. 미설정·오타·`"Mock"`은 전부 `native`로 해석되므로 **설정 누락이 조용한 mock 폴백이 될 수 없다.**
- `createAppContainer.ts` — `NativeAudioUnavailableError`를 예외가 아니라 `AudioResolution` 값으로 표현한다. 앱은 정상 기동하되 오디오 부재를 상태로 노출한다.
- 테스트가 이 두 규칙을 고정한다(`app/appContainer.test.ts`): native 모드 + 바인딩 없음 → `unavailable`이며 mock으로 대체되지 않는다.

**적용 범위**: 메트로놈 탭 1개. 나머지 9개 화면은 여전히 preview mock 경로다 (ARC-001 부분 해소).

## 5. ADR 준수

| ADR                     | 준수 여부       | 비고                                                                         |
| ----------------------- | --------------- | ---------------------------------------------------------------------------- |
| ADR-001 모바일 스택     | 준수            | Expo 57 / RN 0.86 / New Architecture 활성 (`app.json: newArchEnabled: true`) |
| ADR-002 네이티브 오디오 | **미구현**      | 계약과 mock만 존재. JS 타이머 미사용은 준수 (AUD-002)                        |
| ADR-003 로컬 저장소     | 부분 준수       | SQLite 구현은 ADR에 부합. MMKV는 이름만 존재 (SEC-002)                       |
| ADR-004 Tick 모델       | **UI에서 위반** | 도메인은 정확. `RhythmPalette`가 다른 단위 사용 (EDT-002)                    |

## 6. 긍정 평가

- 도메인 순수성이 잘 지켜졌다. `packages/domain`은 워크스페이스 의존성이 0이고, 모든 함수가 새 배열을 반환하며 인자를 변형하지 않는다.
- `audio-contracts`의 상태 기계가 명시적이다. `AudioContractError`의 `not-prepared`/`invalid-state`/`invalid-config` 구분이 실용적이다.
- `SqliteMeasureCardRepository`의 방어적 파싱이 우수하다. 저장된 tick 값을 `createTimeSignature`로 재계산해 검증하고, 불일치 시 `RepositoryError("corrupt")`를 던진다. 저장 시 트랜잭션(`withExclusiveTransactionAsync`)과 이벤트 전체 교체 방식도 `DATA_FLOW.md` "Persistence Flow"에 정확히 부합한다.
- 라우트 파라미터 타입(`navigation/types.ts`)이 각 단계의 필수 입력을 타입으로 강제한다.
