# Handoff: Claude → Codex / Antigravity

- 작성일: 2026-08-06 (최종 갱신 2026-08-07)
- 기준 커밋: `6d14139` + Antigravity 미커밋 작업 트리 → 현재 상태는 `9878cee` 기준 0-A절 참조
- 상세 근거: `docs/review/` 전체
- **현재 유효한 요약은 0-A절이다.** 3~5절은 2026-08-06 시점 기록이며, 해소 여부는 0-A절이 덮어쓴다.

---

## 0-A. 갱신 (2026-08-07, 3차 — 통합 검수 마무리)

기준 커밋 `9878cee` (+ `034b44c`). 아래 판정은 코드 확인과 전체 게이트 재실행에 근거한다.

### 게이트 재실행 결과 (2026-08-07)

| 게이트                           | 2차 후  | 현재                           |
| -------------------------------- | ------- | ------------------------------ |
| `npm run lint`                   | 0 / 0   | **0 errors / 0 warnings**      |
| `npm run typecheck`              | 통과    | **통과**                       |
| `npm test` (vitest)              | 81 통과 | **96 통과 / 12 파일**          |
| `npm run test:ui` (jest)         | 21 통과 | **37 통과 / 12 suite**         |
| `expo export --platform ios`     | 성공    | **성공**                       |
| `expo export --platform android` | 성공    | **성공** (`index-*.hbc` 3.9MB) |

실패로 전환된 기존 테스트는 없다. 소스에 남은 `TODO`/`FIXME` 0건.

### CI 네이티브 빌드 결과 (PR #2, run 31158346774, 커밋 `dbe6d58`)

| Job             | 결과        | 의미                                                                      |
| --------------- | ----------- | ------------------------------------------------------------------------- |
| `ios-build`     | **success** | `pod install` + `xcodebuild -sdk iphonesimulator` 실제 컴파일             |
| `android-build` | **success** | `./gradlew :app:assembleDebug` 실제 컴파일                                |
| 나머지 6개 job  | success     | lint / typecheck / unit-test / ui-test / dependency-audit / bundle-export |

**이로써 "네이티브 컴파일 미검증"은 해소된다.** 남은 미검증 영역은 실기기 실행·오디오 타이밍·권한 대화상자이며, 이는 네이티브 오디오 구현(AUD-001) 이후에만 측정 가능하다.

직전 실행(`b42a891`)의 `android-build`는 실패가 아니라 `cancelled`였다 — 후속 push가 `concurrency.cancel-in-progress`로 취소시킨 것이다.

### 해소된 P0 (근거 확인 완료)

| ID              | 근거                                                                                                            |
| --------------- | --------------------------------------------------------------------------------------------------------------- |
| ARC-001         | `src/app/createAppContainer.ts` composition root. `RootNavigator.tsx`의 10개 화면 전부 `Connected*` 래퍼        |
| IMG-001         | `ExpoImageWorkflowGateway` + `ExpoImageAssetStore`. **단, VisionKit/ML Kit이 아니라 OS 픽커·편집기 기반이다**   |
| SEC-001         | `app.json`에 `NSCamera`/`NSPhotoLibrary`/`NSMicrophoneUsageDescription`, Android `CAMERA`·`RECORD_AUDIO` 선언   |
| EDT-001         | `useRhythmEditorViewModel.ts`에 선택·삽입·이동·삭제·undo·redo·save 구현                                         |
| EDT-002         | `RhythmPalette.tsx`가 도메인 상수 `RHYTHM_DURATIONS`를 import (숫자 재기입 없음)                                |
| PRF-001         | `RhythmTimeline.tsx`가 tick 격자 대신 `startTick / capacityTicks` 비율(%)로 렌더링                              |
| UX-003          | `RhythmEditorScreen.tsx:143` "저장하고 연습하기" CTA + `usePreventRemove(isDirty)` draft 보호(UX-004 동시 해소) |
| UX-002          | `selectTimeSignature(numerator, denominator)`로 계약 일반화                                                     |
| UI-002 / UI-003 | `useMetronomeViewModel.ts`가 `calculateBeatPositions`로부터 `accentIndices`·`beatCount` 파생                    |
| SEC-002         | `MmkvSettingsStore`는 실제 MMKV 어댑터가 되고, 기기 프로덕션은 `SqliteSettingsStore` 사용                       |
| ACR-008         | 카드 삭제·이미지 교체 시 파일 정리(`createPracticeSession.ts:188-218`). 앱 전용 디렉터리 밖은 삭제하지 않음     |

### 남은 릴리스 차단 이슈

1. **AUD-001** — 네이티브 오디오 미구현. `IMPLEMENTATION_STATUS.md`가 그대로 선언 중이며 메트로놈·연습 재생·튜너가 소리를 내지 못한다. **단독으로 RC를 막는다.**
2. **실기기 미검증** — CI가 양 플랫폼 네이티브 컴파일까지는 통과시켰으나, 실기기 실행·오디오 지연·권한 대화상자·인터럽트 시나리오는 여전히 측정되지 않았다.

### 부수 발견 (2026-08-07, 웹 미리보기 실기 확인)

`expo start --web`으로 앱을 띄워 홈·메트로놈 화면을 실제로 렌더링했다. 화면·네비게이션·빈 상태는 정상 동작하며 콘솔 오류 0건(react-native-web deprecation 경고만 존재).

메트로놈 탭에서 사용자에게 노출된 문구가 **`The native metronome module is not linked in this build`** — 영어이고 개발자용 표현이다. `NativeAudioUnavailableError`의 메시지가 그대로 UI 배너로 전달되고 있다. UX-006(영어·개발 문자열)의 추가 사례이며, 도메인/네이티브 오류 메시지와 사용자 카피를 분리해야 한다. 담당은 Antigravity(카피)와 Codex(오류 타입 → 사용자 사유 매핑) 공동이다.

### 남은 비차단 항목

| ID         | 상태                                                                                                 | 담당        |
| ---------- | ---------------------------------------------------------------------------------------------------- | ----------- |
| ACR-004    | beat 이벤트 빈도·드롭 정책 문서 없음                                                                 | Codex       |
| ACR-005    | 센트 변환이 도메인에 없음. `TunerScreen.tsx:23-28`이 status로부터 `1/0.5/0`을 역산 중                | Codex       |
| ACR-006    | overlap 시 `remainingTicks` 의미 미정리 (`validation.ts:79-88` 변경 없음)                            | Codex       |
| ACR-007    | 6/8 복합 박자 그룹핑 미도입 (`beats.ts` 변경 없음)                                                   | Codex       |
| ACR-008c/d | 고아 이미지 정리 경로, `DATA_FLOW.md` 이미지 수명주기 정책                                           | Codex       |
| ACR-009    | 오디오 경로 JS 타이머 금지 lint 규칙 미도입 (`eslint.config.mjs`에 규칙 없음)                        | Codex       |
| A11Y-001   | `TopAppBar`·`BottomNavigation`은 `react-native-safe-area-context`로 이전. `BottomSheet.tsx:9`만 남음 | Antigravity |
| A11Y-004   | `isReduceMotionEnabled` 구독 0건                                                                     | Antigravity |
| UX-006     | 영어 접근성 라벨 잔존: `Close`, `Retry`, `Rotate`, `Confirm`, `Back`                                 | Antigravity |
| DOC-001    | `docs/design/`에 `UI_CONTRACTS.md`만 존재. `DESIGN_SYSTEM.md`/`UX_FLOW.md`/`SCREEN_SPEC.md` 미작성   | Antigravity |
| 번들       | `@expo/vector-icons`가 아이콘 폰트를 전부 포함(실사용 `Feather` 하나)                                | Antigravity |

### Release Candidate 판정 (2026-08-07)

**여전히 No.** 다만 차단 사유가 "제품이 조립되지 않음"에서 **"네이티브 오디오·실기기 검증 부재"** 하나로 좁혀졌다. 배선·저장·이미지 파이프라인·권한 선언은 코드상 성립한다.

**mock을 구현으로 계산하지 않았다**: 위 게이트 통과는 TypeScript 계약과 상태 동작을 증명할 뿐, 오디오 지연·누적 타이밍 오차·마이크 품질·크롭 품질을 증명하지 않는다.

---

## 0. 갱신 (2026-08-06, 2차)

1차 검수 보고 후 사용자 승인으로 범위를 확대했다: **Claude가 배선을 직접 수행한다.**

**RF-011 — 메트로놈 수직 슬라이스 배선 완료.** `apps/mobile/src/app/`에 composition root를 도입하고 메트로놈 탭을 ViewModel → playback store → audio adapter로 실제 연결했다. `ARC-001` 부분 해소, `UI-002` 해소.

**성공 기준을 정확히 기록한다**: 이 슬라이스는 "오디오가 동작한다"를 증명하지 않는다. 네이티브 구현체가 없으므로 native 모드에서 `unavailable` 상태가 정직하게 표면화되는 것, 그리고 나머지 화면이 따를 배선 패턴이 확정된 것이 성과다.

부수 발견: `MetronomeScreen`의 `NumberStepper` 범위가 `20~300`이었다. 오디오 계약은 30 미만을 거부하므로 UI가 무효 BPM을 입력받을 수 있었다 → `30~300`으로 교정.

게이트: lint 0 / typecheck 통과 / vitest **81** / jest **21** / `expo export` ios+android 성공.

아래 3~5절의 "반환" 목록 중 **ARC-001(메트로놈 한정)과 UI-002는 해소됐다.** 나머지는 유효하다.

---

## 1. 한 문단 요약

Codex의 아키텍처 산출물과 Antigravity의 UI 산출물은 **각자 문서에 부합하게 잘 작성되어 있으나, 두 층이 아직 연결되어 있지 않다.** 10개 화면 전부가 `create*PreviewViewModel()` mock에 붙어 있어 Application 층 전체(store 6종, repository, audio adapter, image gateway, 도메인 편집 함수)가 프로덕션 경로에서 한 번도 호출되지 않는다. 동시에 `HanmadiMetronome`/`HanmadiTuner` 네이티브 구현체가 존재하지 않아 오디오·튜너가 실제로 동작할 수 없고, 카메라·이미지 파이프라인과 권한 선언도 없다. 따라서 지시된 8개 핵심 사용자 과업 중 **1개(앱 실행)만 통과한다.**

Claude는 리뷰를 완료하고, 배선·네이티브·제품 플로우를 건드리지 않는 범위에서 10건을 직접 수정했다. lint 23 errors와 UI 테스트 5건 실패를 해소했고 단위 테스트를 50 → 76건으로 늘렸다.

**Release Candidate 여부: No.**

---

## 2. P0 / P1 / P2 요약

### P0 (7건) — 전부 릴리스 차단

| ID      | 내용                                                                          | 주체                |
| ------- | ----------------------------------------------------------------------------- | ------------------- |
| ARC-001 | UI–Application 배선 부재. 전 화면이 no-op mock                                | Codex               |
| AUD-001 | 네이티브 오디오 구현체 없음. `TurboModuleRegistry.get()` → `null`             | Codex               |
| IMG-001 | 이미지 촬영·크롭 파이프라인 없음 (mock 게이트웨이만)                          | Codex               |
| SEC-001 | 카메라·마이크 권한 선언 부재 → iOS 크래시, 스토어 제출 불가                   | Codex               |
| EDT-001 | 편집기 탭·드래그 입력 경로가 전부 빈 함수                                     | Codex + Antigravity |
| EDT-002 | 리듬 팔레트 tick 단위 불일치(4/2/1 vs 240/120/60) → **팔레트 전 버튼 무반응** | Antigravity + Codex |
| PRF-001 | 타임라인이 마디당 최대 960개 터치 뷰, 콘텐츠 폭 28,800px                      | Antigravity         |

> AUD-002는 **긍정 확인**이다: `setInterval`/`setTimeout`이 오디오를 스케줄링하는 사례가 0건이다. PRD Acceptance Criteria와 ADR-002를 현재 코드는 위반하지 않는다.

### P1 (14건)

배선/계약: UI-002(BeatIndicator 하드코딩), UI-003(ticksPerBeat 하드코딩), UX-002(2/4·3/4 누락), UX-003(저장 CTA 부재), UX-004(뒤로가기·draft 보호), SEC-002(MmkvSettingsStore 이름 불일치), AUD-003(beat 이벤트 빈도 정책), TST-002(센트 계산 부재)

Claude 수정 완료: UI-001, UX-001, UX-005, A11Y-002, PRF-002, PRF-003(부분), TST-001, LNT-001

미해소: A11Y-001(SafeAreaView — RN 자체 deprecation 경고 발생)

### P2 (11건)

DOM-001(overlap 시 remainingTicks 왜곡), DOM-002(카운트 라벨 `+2`), DOM-003(6/8 복합 박자), UX-006(영어·개발 문자열), A11Y-003(색 대비 미달), A11Y-004(모션 줄이기), A11Y-005(Dynamic Type), SEC-003(삭제 시 이미지 잔존), DOC-001(설계 문서 3종 부재), PRF-004(스타일 재생성)

SEC-004는 **긍정 확인**: 네트워크 호출·분석 SDK·로깅 0건. PRD Privacy를 현재 코드는 위반하지 않는다.

---

## 3. Claude가 직접 수정한 항목 (10건)

| ID     | 내용                                                                  |
| ------ | --------------------------------------------------------------------- |
| RF-001 | `App.tsx`에 `ThemeProvider` 마운트 — 다크 모드 복구                   |
| RF-002 | 라이브러리 카드 `onTouchEnd` → 접근 가능한 `TouchableOpacity`         |
| RF-003 | `NumberStepper`에 `accessibilityActions` 구현 — 안내와 동작 일치      |
| RF-004 | 애니메이션 값의 렌더-중 ref 접근 제거 (4개 컴포넌트)                  |
| RF-005 | UI 테스트 앵커를 카피 → 라우트 이름·접근성 역할로 전환                |
| RF-006 | lint 23 errors 해소, `featherIcon.ts` 헬퍼 도입                       |
| RF-007 | `StatusBanner` 문구 중복 제거                                         |
| RF-008 | `BeatIndicator`/`BeatDot`/`RhythmTimeline`/`RhythmToken` 메모이제이션 |
| RF-009 | 테스트 +26건 (50 → 76)                                                |
| RF-010 | `CountMode` 타입 강제 — 저장 시 `corrupt` 오류 유발 버그 차단         |

상세 근거·동작 보존 논리는 `docs/review/REFACTORING_LOG.md` 참조.

**⚠ Antigravity 확인 필요 1건**: RF-010에서 "세는 방법"의 세 번째 선택지 라벨을 `타악기` → `둘 다`로 바꿨다. 기존 값 `percussion`이 도메인 `CountMode`에 없었기 때문이다(타악기는 `InstrumentMode` 개념). 최종 문구는 Antigravity가 확정해 주십시오.

---

## 4. Codex로 반환할 항목

**최우선**

1. **ARC-001** — composition root 도입, 화면을 실제 store/adapter에 배선 (`ACR-001`)
2. **AUD-001** — iOS AVAudioEngine / Android Oboe 구현 (ADR-002)
3. **IMG-001** — VisionKit / ML Kit 이미지 게이트웨이 구현
4. **SEC-001** — `app.json` 권한 선언 + 권한 서비스를 OS API에 연결

**계약 확장**

5. **EDT-001** — `RhythmEditorViewModel`에 `selectToken`/`insertAt`/`moveToken`/`deleteToken`/`undo`/`redo` 추가 (`ACR-002`)
6. **UX-002** — `selectFourFour`/`selectSixEight` → `selectTimeSignature(numerator, denominator)`
7. **UI-002 / UI-003** — ViewModel이 `beatCount`, `accentIndices`, `ticksPerBeat`를 `calculateBeatPositions`/`TimeSignature`로부터 파생해 제공
8. **TunerViewModel** — `PitchSample.confidence` 원값 노출 (현재 화면이 status로부터 `1/0.5/0`을 역산 중)
9. **AUD-003** — beat 이벤트 최대 빈도·드롭 정책 명문화 (`ACR-004`)

**판단 요청 (Claude가 적용하지 않음)**

10. `ACR-003` 저장 액션 배치 (제품 플로우 — 공동 확인)
11. `ACR-005` 센트·음 이름 변환을 도메인 순수 함수로 이동 (테스트 가능성)
12. `ACR-006` overlap 상태의 `remainingTicks` 의미
13. `ACR-007` 6/8 복합 박자 그룹핑
14. `ACR-008` 이미지 수명주기 정책 (삭제 시 파일 정리)
15. `ACR-009` 오디오 경로에서 JS 타이머 금지를 lint로 강제
16. **SEC-002** — `MmkvSettingsStore` 이름/구현 불일치 해소

---

## 5. Antigravity로 반환할 항목

**최우선**

1. **EDT-002** — `RhythmPalette`의 `durationTicks`를 `240/120/60`으로 교정. **현재 팔레트 전 버튼이 무반응이다.** 도메인 상수를 export받아 사용할 것 (숫자를 다시 적지 말 것)
2. **PRF-001** — 타임라인 격자를 tick 단위(최대 960칸)가 아니라 표시 해상도 단위(4/4 기준 16칸)로 렌더링하고, 위치를 `containerWidth × (startTick / capacityTicks)` 비율로 계산

**접근성**

3. **A11Y-001** — `react-native`의 `SafeAreaView` → `react-native-safe-area-context`. RN이 이미 deprecation 경고를 출력한다. 하단 CTA에 `useSafeAreaInsets()` 적용
4. **A11Y-003** — 상태 색 대비 개선(warning 2.0:1, success 2.3:1로 비텍스트 3:1 미달). `PitchConfidence`에 색 외 단서 추가
5. **A11Y-004** — `AccessibilityInfo.isReduceMotionEnabled()` 구독, `motion.durationReduced` 토큰 활용
6. **A11Y-005** — 고정 높이(`TopAppBar` 56, 타임라인 120, 프리뷰 100)를 `minHeight`로. Dynamic Type 실기기 검증

**카피·UX**

7. **UX-006** — 개발 문자열 제거(`(VisionKit Crop Area Placeholder)`, `"Native mock preview"`, `"960 ticks"`), 영어 접근성 라벨 한국어화(`Back`/`Close`/`Retry`/`Rotate`/`Confirm`/`Confidence`)
8. **UX-004** — `TopAppBar`에 `onBack` 연결, `isDirty` 시 이탈 확인
9. **DOC-001** — `docs/design/DESIGN_SYSTEM.md`, `UX_FLOW.md`, `SCREEN_SPEC.md` 작성. Claude가 코드를 역으로 문서화하면 소유권이 흐려지므로 대신 쓰지 않았다
10. **PRF-003 부모 측** — `accentIndices`, 타임라인 콜백 등 불안정 props 안정화. 배선과 함께 진행
11. **번들** — `@expo/vector-icons`가 약 4MB의 아이콘 폰트를 전부 포함한다(실사용은 `Feather` 하나)
12. RF-010의 "둘 다" 라벨 확정

---

## 6. 테스트 결과

| 게이트                   | 기준선                 | 1차 후  | 2차 후 (RF-011) |
| ------------------------ | ---------------------- | ------- | --------------- |
| `npm run lint`           | 23 errors / 6 warnings | 0 / 0   | **0 / 0**       |
| `npm run typecheck`      | 통과                   | 통과    | **통과**        |
| `npm test` (vitest)      | 50 통과                | 76 통과 | **81 통과**     |
| `npm run test:ui` (jest) | 8 통과 / 5 실패        | 13 통과 | **21 통과**     |

기존 테스트 중 실패로 전환된 것은 없다.

실행:

```bash
npm start                                  # native — 네이티브 부재 시 unavailable 표시
EXPO_PUBLIC_AUDIO_MODE=mock npm start      # 결정적 mock (무음, BeatIndicator 정지)
```

---

## 7. 빌드 결과

| 항목                             | 기준선                     | 현재     |
| -------------------------------- | -------------------------- | -------- |
| `expo export --platform ios`     | 성공                       | **성공** |
| `expo export --platform android` | 성공 (`index-*.hbc` 3.5MB) | **성공** |

**빌드 검증의 의미를 정확히 기록한다.** `npm run build`는 `expo export`이며 **JavaScript 번들 검증**이다. Xcode/Gradle 네이티브 컴파일, 코드 서명, 실기기 실행은 검증하지 않았다. 네이티브 오디오 구현체가 없으므로 번들 성공은 오디오·카메라가 동작한다는 근거가 **아니다.**

---

## 8. 남은 기술 부채

| 항목                                           | 성격                                                                              |
| ---------------------------------------------- | --------------------------------------------------------------------------------- |
| Application 층 전체가 테스트에서만 참조됨      | 배선 완료 시 자동 해소                                                            |
| `primitives.tsx`, `InMemorySettingsStore` 중복 | 배선 후 정리 판단                                                                 |
| `SqliteMeasureCardRepository.list()`의 N+1     | 측정 근거 없어 수정 안 함. 카드 수백 개 이상에서 재검토                           |
| `useMemo(() => StyleSheet.create(...))` 패턴   | 측정 근거 없어 수정 안 함                                                         |
| `madge`/`knip` 미설치                          | 순환 의존·미사용 코드 탐지를 수동 grep으로 대체함. 한계는 `BASELINE.md` §5에 기록 |
| `React.memo`의 실효 제한                       | 부모 props 안정화 전까지 효과 없음 (RF-008에 정직하게 기록)                       |
| 네이티브 타이밍 검증 부재                      | 구현 후 장시간 드리프트 측정·인터럽트 시나리오 매트릭스 필요                      |

---

## 9. Release Candidate 판정

**No.**

### Release 차단 이슈

1. **ARC-001** — 핵심 과업 8개 중 7개가 성립하지 않는다
2. **AUD-001** — 메트로놈·연습 재생·튜너가 소리를 내지 못한다. 제품의 세 기둥 전부
3. **IMG-001** — 촬영·크롭이 불가능하다. 제품 진입점 자체가 없다
4. **SEC-001** — 권한 문자열 부재로 iOS 크래시 및 스토어 제출 불가
5. **EDT-002** — 리듬 팔레트가 완전 무반응이다
6. **PRF-001** — 편집기가 사용 불가능한 렌더 규모다
7. **UX-003** — 저장 경로가 없어 제품의 반복 루프가 닫히지 않는다

### 판정 근거의 성격

이 판정은 UI 품질이나 코드 스타일에 대한 것이 아니다. Antigravity의 컴포넌트 계약 준수와 접근성 기본기(터치 타겟, role/state, 상태 컴포넌트, 단일 주요 CTA)는 양호하며, Codex의 도메인 순수성·상태 기계·저장소 방어적 파싱도 우수하다.

문제는 **제품이 아직 조립되지 않았다**는 것이다. `docs/architecture/NATIVE_MODULES.md`의 "Current Status" 표가 이미 정직하게 선언한 대로 네이티브 구현은 전무하며, 여기에 배선 부재가 더해졌다.

`ARCHITECTURE.md`의 "Success Boundary"를 그대로 인용한다:

> TypeScript mocks prove API and state behavior. They do not prove audio latency, accumulated timing error, microphone quality, image-crop quality, or background policy.

이 리뷰는 그 경계를 지켰다. **mock을 구현으로 평가하지 않았고, 실행하지 않은 검증을 통과로 기록하지 않았다.**
