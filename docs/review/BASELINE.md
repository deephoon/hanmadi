# Baseline (수정 전 상태)

- 측정일: 2026-08-06
- 대상 커밋: `6d14139 fix(domain): keep repeat count within MVP scope`
- 작업 트리: dirty (Antigravity UI 작업이 uncommitted 상태 — `git status` 기준 modified 16, untracked 22)
- Node: `>=22 <23` (package.json engines)

이 문서는 **Claude가 코드를 수정하기 전** 상태를 기록한다. 수정 후 결과는 `REFACTORING_LOG.md`와 `CLAUDE_FINAL_HANDOFF.md`에 별도로 기록한다.

## 1. 명령별 결과

| 항목              | 명령                           | 결과                                                                      |
| ----------------- | ------------------------------ | ------------------------------------------------------------------------- |
| 의존성 설치       | `npm install`                  | 이미 설치됨 (`node_modules` 존재, 재설치 불필요)                          |
| Lint              | `npm run lint` (eslint)        | **실패 — 29 problems (23 errors, 6 warnings)**                            |
| Typecheck         | `npm run typecheck` (`tsc -b`) | **통과**                                                                  |
| 단위 테스트       | `npm test` (vitest)            | **통과 — 7 files / 50 tests**                                             |
| UI 테스트         | `npm run test:ui` (jest-expo)  | **실패 — 2 suites failed, 5 failed / 8 passed (13 tests)**                |
| iOS 빌드 검증     | `npm run export:ios`           | **통과** (`expo export --platform ios`)                                   |
| Android 빌드 검증 | `npm run export:android`       | **통과** (`expo export --platform android`, `index-*.hbc` 3.5MB)          |
| 미사용 코드 탐지  | —                              | 도구 미설치, 수동 grep으로 대체 (아래 4절)                                |
| 순환 의존 탐지    | —                              | 도구 미설치, `tsc -b` 프로젝트 참조 + eslint `import/*`로 대체 (아래 5절) |

### 빌드 검증의 한계 (명시)

`npm run build`는 `expo export`이며 **JavaScript 번들 검증**이다. Xcode/Gradle 네이티브 컴파일, 서명, 디바이스 실행은 검증하지 않았다. 이 프로젝트에는 네이티브 오디오 구현체가 존재하지 않으므로(§ AUD-001), 번들 성공은 **오디오·카메라 기능이 동작한다는 근거가 아니다.**

## 2. Lint 실패 상세 (23 errors / 6 warnings)

| 파일                                                     | 위치  | 규칙                                 | 내용                                                              |
| -------------------------------------------------------- | ----- | ------------------------------------ | ----------------------------------------------------------------- |
| `apps/mobile/src/components/TunerGauge.tsx`              | 18:22 | `react-hooks/refs`                   | 렌더 중 `Animated.Value` ref 접근                                 |
| `apps/mobile/src/components/TunerGauge.tsx`              | 36:65 | `@typescript-eslint/no-explicit-any` | `fontWeight as any`                                               |
| `apps/mobile/src/features/editor/RhythmEditorScreen.tsx` | 2:46  | `no-unused-vars`                     | 미사용 `Image` import                                             |
| `apps/mobile/src/features/setup/MeasureSetupScreen.tsx`  | 80:27 | `no-explicit-any`                    | `onChange={(val: any) => ...}`                                    |
| `apps/mobile/src/navigation/RootNavigator.tsx`           | 123:1 | `import/first` (warning)             | 모듈 본문 중간의 `import`                                         |
| `packages/design-tokens/src/components.ts`               | 1:15  | `no-unused-vars`                     | 미사용 `PropsWithChildren`                                        |
| 그 외                                                    | —     | `no-explicit-any` 등                 | 주로 `@expo/vector-icons` `name as any`, `fontWeight as any` 패턴 |

전량 Antigravity가 추가한 신규 파일에서 발생했다. `packages/design-tokens/src/components.ts` 1건만 Codex 소유 경로다.

## 3. UI 테스트 실패 상세 (5건)

| 테스트                                                                   | 원인                                                                                                                         |
| ------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------- |
| `RootNavigator › switches among the three root tools`                    | 기대 문자열 `"오늘 어떤 부분을 연습할까요?"`, `"빠르기와 박자를 맞춰보세요."`, `"악기 소리를 내주세요."` 가 신규 화면에 없음 |
| `PracticeNavigator › registers and renders the PracticeHome screen`      | 기대 `"오늘 어떤 부분을 연습할까요?"` → 실제 `"어려운 한 마디만\n찍어보세요"`                                                |
| `PracticeNavigator › registers and renders the ScoreCapture screen`      | 기대 `"악보 한 마디 찍기"`(제목) → 실제 TopAppBar 제목 `"사진 촬영"`                                                         |
| `PracticeNavigator › registers and renders the PracticePlayer screen`    | 기대 `"따라 하기"` → 실제 제목은 `model.title` (`"첫 마디"`)                                                                 |
| `screen state contracts › offers rest filling for an incomplete measure` | 기대 `"쉼표로 채우기"` → 실제 라벨 `"남은 박자 쉼표로 채우기"` (`getByText`는 완전 일치)                                     |

**성격:** 코드 버그가 아니라 **Codex 테스트가 고정한 카피와 Antigravity가 새로 쓴 카피의 불일치**다. `docs/design/UI_CONTRACTS.md`는 "라우트 이름과 ViewModel 형태"를 불변 계약으로 명시하지만 **화면 카피는 불변 계약에 포함되어 있지 않다.** 따라서 카피 변경 권한은 Antigravity에 있고, 테스트 쪽이 낡았다고 판단한다 (`TST-001` 참조).

## 4. 미사용 코드 (수동 grep 결과)

테스트 파일을 제외한 프로덕션 참조가 **0건**인 모듈:

```
apps/mobile/src/application/playback/createPlaybackStore.ts
apps/mobile/src/application/tuner/createTunerStore.ts
apps/mobile/src/application/editor/createRhythmEditorStore.ts
apps/mobile/src/application/flow/createPracticeFlowStore.ts
apps/mobile/src/application/permissions/createPermissionStore.ts
apps/mobile/src/application/audio/createInterruptionStore.ts
apps/mobile/src/application/image/ImageWorkflowGateway.ts
apps/mobile/src/application/repositories/MeasureCardRepository.ts
apps/mobile/src/application/settings/SettingsStore.ts
apps/mobile/src/infrastructure/storage/SqliteMeasureCardRepository.ts
apps/mobile/src/infrastructure/storage/InMemoryMeasureCardRepository.ts
apps/mobile/src/infrastructure/settings/MmkvSettingsStore.ts
apps/mobile/src/infrastructure/settings/InMemorySettingsStore.ts
apps/mobile/src/native/adapters/createNativeAudioAdapters.ts
apps/mobile/src/native/adapters/loadNativeAudioBindings.ts
apps/mobile/src/components/primitives.tsx
packages/domain/src/editing.ts  (insertRhythmEvent / moveRhythmEvent / resizeRhythmEvent)
packages/domain/src/beats.ts    (calculateBeatPositions / calculateCountLabels)
```

`ThemeProvider` 컴포넌트도 **정의만 되어 있고 어디에서도 렌더링되지 않는다** (`apps/mobile/App.tsx`가 import하지 않음). `useTheme()`는 `createContext(lightTheme)` 기본값을 반환한다.

이는 "죽은 코드"가 아니라 **UI–Application 배선이 아직 없다는 증거**다. 삭제 대상이 아니라 연결 대상이다 (`ARC-001`).

## 5. 순환 의존

`tsc -b` 프로젝트 참조 그래프는 순환 없이 빌드된다:

```
domain → (없음)
audio-contracts → (없음)
design-tokens → (없음)
test-utils → domain
apps/mobile → domain, audio-contracts, design-tokens
```

파일 단위 순환은 전용 도구 없이 완전 검증하지 못했다. `import/first` 경고 1건 외 eslint `import/*` 위반은 없다. **한계:** `madge`/`knip` 미설치이며, 리뷰 범위상 신규 devDependency를 추가하지 않았다.

## 6. 요약

- 타입·번들·도메인 단위 테스트는 건강하다.
- Lint와 UI 테스트 게이트는 이미 붉은 상태다.
- 빌드 성공은 **UI 셸이 번들된다**는 의미이며, 제품 기능 동작과 무관하다.
