# Review Report

- 리뷰어: Claude (Principal Code Reviewer)
- 일자: 2026-08-06
- 대상: Codex 아키텍처 산출물 + Antigravity UI 산출물 통합 상태
- 기준선: `docs/review/BASELINE.md`

> 이 문서는 **리뷰 결과만** 담는다. Claude가 실제로 수정한 내역은 `REFACTORING_LOG.md`에 분리 기록한다.

---

## 0. 총평

핵심 사실 하나가 나머지 모든 판단을 지배한다.

**UI 층과 Application 층은 아직 연결되어 있지 않다.** `apps/mobile/src/navigation/RootNavigator.tsx`가 10개 화면 전부에 `create*PreviewViewModel()` mock을 주입한다. Zustand store 6종, `MeasureCardRepository`, `SqliteMeasureCardRepository`, `AudioAdapters`, `ImageWorkflowGateway`, 도메인 `editing.ts`·`beats.ts` — 이 중 어느 것도 프로덕션 코드 경로에서 참조되지 않는다 (근거: `BASELINE.md` §4).

동시에 **네이티브 오디오 구현체가 존재하지 않는다.** `HanmadiMetronome` / `HanmadiTuner`를 등록하는 Swift·Kotlin 클래스가 `ios/` `android/` 어디에도 없으므로 `TurboModuleRegistry.get()`은 항상 `null`을 반환한다. 이는 `docs/architecture/NATIVE_MODULES.md`의 "Current Status" 표가 이미 정직하게 선언한 내용과 일치한다.

따라서 이 리뷰는 다음을 **평가하지 않는다**: 오디오 지연, 누적 타이밍 오차, 위상 정합성, 인터럽트 복구, 마이크 품질, 이미지 크롭 품질, 백그라운드 정책. 이들은 네이티브 구현과 실기기 증거 없이는 주장할 수 없다. mock은 구현으로 평가하지 않았다.

**Release Candidate 판정: No.**

### Severity 분포

| Severity | 건수 | 정의                                             |
| -------- | ---- | ------------------------------------------------ |
| P0       | 7    | 핵심 사용자 과업이 성립하지 않거나 출시가 불가능 |
| P1       | 14   | 주요 기능·품질 게이트 결함, 출시 전 해소 필요    |
| P2       | 11   | 정확성·일관성·완성도 문제, 출시 후 처리 가능     |

### 수정 주체 분포

| 주체           | 건수 |
| -------------- | ---- |
| Codex          | 12   |
| Antigravity    | 9    |
| Claude         | 8    |
| 공동/판단 필요 | 3    |

---

## P0 — 릴리스 차단

### ARC-001

- **Severity**: P0
- **영역**: 아키텍처 / 배선
- **파일 및 위치**: `apps/mobile/src/navigation/RootNavigator.tsx:36-121`, `apps/mobile/src/features/*/viewModel.ts` 전체
- **문제**: 모든 화면이 `create*PreviewViewModel()`로 주입된 no-op mock을 사용한다. 네비게이션 콜백만 override되고 나머지 액션은 전부 `const noOp = () => undefined`다. Application 층 store, repository, audio adapter는 테스트에서만 참조된다.
- **사용자 영향**: 앱을 실행해 화면 사이를 이동할 수는 있으나, **BPM 조절·박자 선택·음표 추가·재생·저장·삭제 중 어느 것도 실제로 동작하지 않는다.** PRD "Primary Flow" 1–6단계가 모두 성립하지 않는다.
- **기술적 영향**: `docs/architecture/ARCHITECTURE.md`가 정의한 `Screens → ViewModels → application stores → domain/infrastructure` 경로가 두 번째 화살표에서 끊겨 있다. 배선 시점에 화면 계약과 store 계약의 불일치(§ UX-001, EDT-002)가 한꺼번에 드러날 것이다.
- **권장 수정**: composition root를 도입해 실제 store/adapter로부터 ViewModel을 구성하고, `create*PreviewViewModel`은 Storybook·테스트 전용으로 격리한다. `ARCHITECTURE.md` "Runtime Composition"이 요구하는 대로, 네이티브 모듈 부재 시 조용한 fallback 없이 unavailable 상태를 노출해야 한다.
- **수정 주체**: **Codex**

### AUD-001

- **Severity**: P0
- **영역**: 메트로놈 엔진 / 네이티브
- **파일 및 위치**: `apps/mobile/src/native/specs/NativeMetronome.ts:44`, `NativeTuner.ts:31`, `apps/mobile/ios/`, `apps/mobile/android/`
- **문제**: TurboModule 스펙과 `MockNativeMetronome`/`MockNativeTuner`만 존재한다. `HanmadiMetronome`·`HanmadiTuner`를 등록하는 네이티브 클래스가 없다. `ios/app/` 하위에는 `AppDelegate.swift`만, `android/.../hanmadi/` 하위에는 `MainActivity.kt`·`MainApplication.kt`만 존재한다.
- **사용자 영향**: 메트로놈, 연습 재생, 튜너 — 제품의 세 기둥 전부 실제로 소리를 내거나 음정을 분석하지 못한다.
- **기술적 영향**: ADR-002가 요구한 항목이 전부 미검증이다 — AVAudioEngine/Oboe 샘플 클럭 마스터, pause/resume 위상 정합성, BPM 변경 시 누적 오차, AVAudioSession 카테고리, 인터럽트(통화·Siri·알람), 라우트 변경(이어폰·Bluetooth), 샘플레이트 변경, 세션 복구, 백그라운드 정책. **이 중 어느 것도 "검수 통과"로 기록할 수 없다.**
- **권장 수정**: ADR-002의 플랫폼 방향대로 구현한다. 구현 후 별도의 네이티브 타이밍 검증(장시간 드리프트 측정, 인터럽트 시나리오 매트릭스)이 필요하다.
- **수정 주체**: **Codex**

### AUD-002

- **Severity**: P0
- **영역**: JS 타이머 검사 (긍정 확인)
- **파일 및 위치**: `apps/mobile/src` 전체
- **문제**: 없음. **`setInterval`·`setTimeout`이 오디오 스케줄링에 사용된 사례를 발견하지 못했다.** 전체 소스에서 두 API의 호출이 0건이다.
- **사용자 영향**: 해당 없음.
- **기술적 영향**: PRD Acceptance Criteria "No JavaScript timer schedules audio" 및 ADR-002의 금지 사항을 현재 코드는 위반하지 않는다. **단, 이는 오디오 코드가 아예 없기 때문이며, 네이티브 구현 이후 재검증이 필요하다.**
- **권장 수정**: 없음. 회귀 방지를 위해 eslint `no-restricted-globals`로 `setInterval`/`setTimeout` 사용을 오디오 경로에서 금지하는 규칙 추가를 제안한다.
- **수정 주체**: Claude (lint 규칙 제안만, `ACR` 참조)

### IMG-001

- **Severity**: P0
- **영역**: 이미지 파이프라인
- **파일 및 위치**: `apps/mobile/src/application/image/ImageWorkflowGateway.ts:59-95`, `apps/mobile/package.json`
- **문제**: `ImageWorkflowGateway`의 유일한 구현은 `InMemoryImageWorkflowGateway`이며 `mock://captured-score` 같은 문자열을 반환한다. `expo-camera`, `expo-image-picker`, `expo-image-manipulator`, VisionKit/ML Kit 어느 의존성도 설치되어 있지 않다. `ScoreCaptureScreen`과 `ScoreCropScreen`은 빈 `View` placeholder를 렌더링하며, 크롭 화면에는 `(VisionKit Crop Area Placeholder)` 문자열이 그대로 노출된다.
- **사용자 영향**: PRD Primary Flow 1–2단계(촬영·크롭)가 불가능하다. 제품의 진입점 자체가 없다.
- **기술적 영향**: 원본 이미지 보관 정책, 임시 파일 삭제, 카드 삭제 시 이미지 정리 — 전부 미정의 상태로 남는다 (§ SEC-003).
- **권장 수정**: `NATIVE_MODULES.md` "Platform Direction"대로 iOS VisionKit / Android ML Kit 경로를 게이트웨이 뒤에 구현한다.
- **수정 주체**: **Codex**

### SEC-001

- **Severity**: P0
- **영역**: 보안·개인정보 / 권한
- **파일 및 위치**: `apps/mobile/app.json:1-24`
- **문제**: `app.json`에 `NSCameraUsageDescription`, `NSMicrophoneUsageDescription`, `NSPhotoLibraryUsageDescription` 및 Android `CAMERA`/`RECORD_AUDIO` 권한 선언이 전혀 없다. `plugins`에는 `expo-sqlite`만 있다.
- **사용자 영향**: 카메라·마이크 권한 요청 시점에 iOS는 즉시 크래시하고, 스토어 심사를 통과할 수 없다. PRD "권한 요청 이유가 명확함" 요구가 충족되지 않는다.
- **기술적 영향**: `createPermissionStore`가 정의한 `unknown/requesting/granted/denied/blocked` 전이 모델은 OS 권한 API와 연결되어 있지 않아 현재 순수 메모리 상태 기계다.
- **권장 수정**: `app.json`에 한국어 사용 목적 문자열을 추가하고, 권한 서비스를 실제 OS API에 연결한다. PRD Privacy 절의 "필요한 권한만" 원칙에 따라 그 외 권한은 추가하지 않는다.
- **수정 주체**: **Codex**

### EDT-001

- **Severity**: P0
- **영역**: 리듬 편집기 / 입력 경로
- **파일 및 위치**: `apps/mobile/src/features/editor/RhythmEditorScreen.tsx:66-76`
- **문제**: `RhythmTimeline`에 전달되는 상호작용 콜백이 전부 빈 함수다.
  ```tsx
  onSelectToken={() => {}}
  onMoveToken={() => {}}
  onSelectEmptyTick={() => {}}
  ```
  드래그도 탭도 실제 동작이 없다. `RhythmTimeline` 자체에도 드래그 제스처 구현이 없다 (`react-native-gesture-handler`는 설치되어 있으나 컴포넌트에서 사용하지 않음). 음표 선택·이동·삭제·실행 취소·다시 실행·복사 경로가 존재하지 않는다.
- **사용자 영향**: PRD MVP Outcomes **"Tap input is always available alongside drag and drop"** 및 UI_CONTRACTS "Drag and drop always has a tap-based alternative"가 위반된다. 정확히 말하면 두 경로 **모두** 없다.
- **기술적 영향**: 도메인이 제공하는 `insertRhythmEvent` / `moveRhythmEvent` / `resizeRhythmEvent`가 프로덕션 경로에서 한 번도 호출되지 않는다. 편집기 ViewModel(`RhythmEditorViewModel`)의 표면이 `addQuarterNote` / `fillRemainingWithRest` / `preview` 세 개뿐이라 도메인 능력을 표현하지 못한다.
- **권장 수정**: ViewModel 계약을 `selectToken(id)`, `moveToken(id, startTick)`, `insertAt(startTick, type, durationTicks)`, `deleteToken(id)`, `undo()`, `redo()`로 확장(Codex)한 뒤, 타임라인의 탭·드래그 인터랙션을 구현한다(Antigravity). 계약 확장이므로 `ACR-002` 참조.
- **수정 주체**: **Codex (계약) + Antigravity (인터랙션)**

### EDT-002

- **Severity**: P0
- **영역**: 리듬 편집기 / Tick 단위 계약 위반
- **파일 및 위치**: `apps/mobile/src/components/RhythmPalette.tsx:11-17`, `apps/mobile/src/features/editor/RhythmEditorScreen.tsx:81-85`
- **문제**: 팔레트가 발행하는 `durationTicks`가 도메인 tick 모델과 다른 단위다.
  ```ts
  { label: '♩', durationTicks: 4,  type: 'note' }   // 4분음표 = 240 ticks 이어야 함
  { label: '♪', durationTicks: 2,  type: 'note' }   // 8분음표 = 120
  { label: '♬', durationTicks: 1,  type: 'note' }   // 16분음표 = 60
  ```
  ADR-004는 온음표 = 960 ticks, 4분음표 = 240 ticks로 고정한다. 그리고 편집기 화면은 `duration === 240`일 때만 반응한다:
  ```tsx
  onSelect={(type, duration) => { if (type === "note" && duration === 240) model.addQuarterNote(); }}
  ```
  팔레트는 240을 절대 발행하지 않으므로 **어떤 팔레트 버튼을 눌러도 아무 일도 일어나지 않는다.**
- **사용자 영향**: 음표·쉼표 입력이라는 핵심 과업이 무반응이다. 오류 메시지도 없어 사용자는 앱이 멈춘 것으로 인식한다.
- **기술적 영향**: 배선 이후 이 값이 그대로 도메인에 전달되면 4-tick 음표가 생성되어, 4/4 마디를 채우는 데 240개의 음표가 필요한 무의미한 상태가 된다. `validateMeasure`는 이를 `incomplete`로만 보고하므로 조용히 잘못된 데이터가 쌓인다.
- **권장 수정**: 팔레트 옵션을 `240 / 120 / 60`(및 쉼표 동일)로 교정하고, 편집기의 `duration === 240` 특수 분기를 제거한 뒤 일반화된 삽입 액션에 연결한다. 상수는 도메인에서 export하여 UI가 숫자를 다시 적지 않게 한다.
- **수정 주체**: **Antigravity (팔레트 값) + Codex (도메인 상수 export)**

### PRF-001

- **Severity**: P0
- **영역**: 성능 / 리듬 타임라인
- **파일 및 위치**: `apps/mobile/src/components/RhythmTimeline.tsx:20, 34-51`
- **문제**: 타임라인이 tick 하나당 `TouchableOpacity`를 하나씩 렌더링하고, tick당 폭을 30px로 잡는다.
  ```tsx
  const TICK_WIDTH = 30;
  ...
  contentContainerStyle={{ width: capacityTicks * TICK_WIDTH }}
  {Array.from({ length: capacityTicks }).map((_, i) => <TouchableOpacity ... />)}
  ```
  4/4 마디의 `capacityTicks`는 **960**이다. 즉 **960개의 터치 가능한 뷰**와 **28,800px 폭의 스크롤 콘텐츠**가 생성된다. 6/8은 720개 / 21,600px다.
- **사용자 영향**: 편집기 진입 시 프레임 드롭과 수 초 단위 지연, 저사양 기기에서는 메모리 압박. 4분음표 하나가 화면 폭의 약 18배(7,200px)를 차지하므로 마디 전체를 볼 수 없다. 편집기가 사실상 사용 불가능하다.
- **기술적 영향**: tick을 "픽셀 격자"로 오해한 설계다. tick은 음악적 해상도 단위이지 UI 격자가 아니다. `onSelectEmptyTick(i)`도 tick 단위로 발행되어, 배선되더라도 사용자가 의도한 위치를 표현하지 못한다.
- **권장 수정**: 격자를 tick이 아니라 **표시 해상도**(예: 16분음표 = 60 ticks 단위, 4/4 기준 16칸)로 렌더링하고, 전체 마디가 화면 폭에 맞도록 `measureWidth / capacityTicks` 비율로 위치를 계산한다. 배경 격자는 `TouchableOpacity` 대신 단일 Pressable + 좌표→tick 변환으로 처리한다.
- **수정 주체**: **Antigravity** (측정 근거: `PERFORMANCE_AUDIT.md` §2)

---

## P1 — 출시 전 해소 필요

### UI-001

- **Severity**: P1
- **영역**: 디자인 시스템 / 테마
- **파일 및 위치**: `apps/mobile/App.tsx:7-14`, `apps/mobile/src/design-system/ThemeProvider.tsx`
- **문제**: `ThemeProvider`가 **어디에서도 렌더링되지 않는다.** `App.tsx`는 `SafeAreaProvider`와 `RootNavigator`만 마운트하며 `ThemeProvider`를 import조차 하지 않는다. 모든 `useTheme()` 호출은 `createContext(lightTheme)`의 기본값을 받는다.
- **사용자 영향**: OS 다크 모드를 켜도 앱은 항상 라이트 테마로 렌더링된다. 어두운 환경(악기 연습실, 무대 뒤)에서 눈부심이 발생한다.
- **기술적 영향**: `darkTheme`(`theme.ts:200-243`)과 `useColorScheme()` 구독이 죽은 코드다. UI_CONTRACTS "Theme implementations must provide light and dark color values" 요구가 실질적으로 미충족이다.
- **권장 수정**: `App.tsx`에서 `<ThemeProvider>`로 `<RootNavigator />`를 감싼다. 단일 라인 변경이며 동작 회귀 위험이 낮다.
- **수정 주체**: **Claude** (수정 완료 — `REFACTORING_LOG.md` RF-001)

### UI-002

- **Severity**: P1
- **영역**: UI / 박자 표현
- **파일 및 위치**: `apps/mobile/src/features/metronome/MetronomeScreen.tsx:47-53`, `apps/mobile/src/features/player/PracticePlayerScreen.tsx:51-57`
- **문제**: `BeatIndicator`에 `beatCount={4}`, `accentIndices={[0]}`가 하드코딩되어 있다. `model.meterLabel`은 화면에 표시조차 되지 않는다.
- **사용자 영향**: 3/4 또는 6/8을 선택해도 점이 4개만 표시된다. 시각 박자 안내가 실제 박자와 어긋나 연습을 방해한다.
- **기술적 영향**: 도메인 `calculateBeatPositions(timeSignature)`가 정확히 이 계산(`beatIndex`, `isPrimaryAccent`)을 제공하지만 사용되지 않는다. 또한 `accentIndices={[0]}`는 매 렌더마다 새 배열을 생성해 `React.memo` 적용을 무력화한다 (§ PRF-002).
- **권장 수정**: ViewModel이 `beatCount`와 `accentIndices`를 `calculateBeatPositions`로부터 파생해 제공하고, 화면은 그대로 전달한다.
- **수정 주체**: **Codex (ViewModel) + Antigravity (전달)**

### UI-003

- **Severity**: P1
- **영역**: 리듬 편집기 / tick 단위
- **파일 및 위치**: `apps/mobile/src/features/editor/RhythmEditorScreen.tsx:69`
- **문제**: `ticksPerBeat={240}`이 하드코딩되어 있다. 6/8의 `ticksPerBeat`는 120이다 (ADR-004: `960 / denominator`).
- **사용자 영향**: 6/8 선택 시 타임라인 박자 구분선이 실제 박과 다른 위치에 그려진다.
- **기술적 영향**: `TimeSignature.ticksPerBeat`가 이미 계산되어 있음에도 UI가 숫자를 다시 적었다. 박자표가 늘어날 때마다 같은 종류의 버그가 재발한다.
- **권장 수정**: ViewModel에 `ticksPerBeat`를 노출하고 화면이 이를 전달한다.
- **수정 주체**: **Codex (ViewModel) + Antigravity (전달)**

### UX-001

- **Severity**: P1
- **영역**: UX / 도메인 열거형 불일치
- **파일 및 위치**: `apps/mobile/src/features/setup/MeasureSetupScreen.tsx:74-82`
- **문제**: 세는 방법 선택지의 값이 도메인 `CountMode`와 다르다.
  ```tsx
  { label: "숫자",    value: "number" }      // OK
  { label: "리듬 말", value: "syllable" }    // 도메인은 "rhythm"
  { label: "타악기",  value: "percussion" }  // 도메인에 없음 ("both" | "click"만 존재)
  ```
  타입 불일치는 `onChange={(val: any) => model.selectCountMode(val)}`의 `any` 캐스팅으로 은폐되어 typecheck를 통과한다.
- **사용자 영향**: 배선 후 "리듬 말"·"타악기" 선택이 무시되거나 저장 시 `RepositoryError("corrupt", "Invalid count mode: syllable")`로 실패한다.
- **기술적 영향**: `SqliteMeasureCardRepository.parseCountMode`가 `number|rhythm|both|click`만 허용하므로 저장 단계에서 터진다. `any` 캐스팅이 컴파일 타임 방어를 제거했다.
- **권장 수정**: `SegmentedControl<CountMode>`로 제네릭을 명시해 `any`를 제거하면 컴파일러가 즉시 잡는다. 라벨 매핑은 `number→숫자`, `rhythm→리듬 말`, `click→클릭`, `both→숫자+리듬 말`.
- **수정 주체**: **Claude (타입 강제) + Antigravity (라벨 확정)**

### UX-002

- **Severity**: P1
- **영역**: UX / 기능 커버리지
- **파일 및 위치**: `apps/mobile/src/features/setup/MeasureSetupScreen.tsx:64-72`, `apps/mobile/src/features/setup/viewModel.ts:11-12`
- **문제**: 박자표 선택지가 4/4와 6/8 두 개뿐이다. ViewModel도 `selectFourFour()` / `selectSixEight()` 두 액션만 노출한다. 지시된 검수 대상은 2/4, 3/4, 4/4, 6/8이다.
- **사용자 영향**: 왈츠(3/4), 행진곡(2/4) 악보를 연습할 수 없다.
- **기술적 영향**: 도메인 `createTimeSignature(numerator, denominator)`는 임의 조합을 지원하므로 도메인 제약이 아니라 ViewModel 표면의 제약이다. 박자표마다 전용 메서드를 만드는 설계는 확장할수록 악화된다.
- **권장 수정**: `selectTimeSignature(numerator, denominator)` 단일 액션으로 일반화한다.
- **수정 주체**: **Codex**

### UX-003

- **Severity**: P1
- **영역**: UX / 핵심 과업 누락
- **파일 및 위치**: `apps/mobile/src/features/player/PracticePlayerScreen.tsx`, `apps/mobile/src/features/editor/RhythmEditorScreen.tsx`
- **문제**: **저장(save) CTA가 어느 화면에도 없다.** 편집기의 최종 CTA는 "들어보기", 플레이어에는 재생/일시정지뿐이다. `PracticeHomeScreen`과 `MeasureLibraryScreen`은 저장된 카드를 보여주지만 저장하는 경로가 없다.
- **사용자 영향**: 지시된 핵심 과업 7번(저장)과 8번(다시 실행)이 성립하지 않는다. 사용자는 앱을 닫는 순간 작업을 잃는다. PRD Primary Flow 6단계 "Save the card locally"가 UI에 존재하지 않는다.
- **기술적 영향**: `MeasureCardRepository.save`와 `createRhythmEditorStore.markSaved`가 호출되는 지점이 없다. `STATE_MODEL.md` "Editor Invariant"가 요구한 "explicit save action"이 UI에 없다.
- **권장 수정**: 편집기 또는 플레이어에 명시적 저장 액션을 배치한다. 어느 화면에 둘지는 UX_FLOW 결정 사항이므로 제품 플로우 협의 대상이다.
- **수정 주체**: **공동 확인 (Codex + Antigravity)** — `ACR-003`

### UX-004

- **Severity**: P1
- **영역**: UX / 데이터 손실
- **파일 및 위치**: `apps/mobile/src/features/setup/MeasureSetupScreen.tsx:34`, `editor/RhythmEditorScreen.tsx:39`, `player/PracticePlayerScreen.tsx:26`, `library/MeasureLibraryScreen.tsx:26`, `settings/SettingsScreen.tsx:25`
- **문제**: 이 화면들의 `TopAppBar`에 `onBack`이 전달되지 않아 뒤로 가기 버튼이 렌더링되지 않는다. Android 하드웨어 뒤로 가기와 iOS 스와이프는 여전히 동작하지만, 미저장 draft에 대한 확인 없이 화면을 벗어난다. `app.json`의 `predictiveBackGestureEnabled: false`는 제스처 예측만 끌 뿐 이탈 자체를 막지 않는다.
- **사용자 영향**: 편집 중 실수로 뒤로 가면 작업이 조용히 사라진다. 되돌릴 방법이 없다 (실행 취소도 없음, § EDT-001).
- **기술적 영향**: `createRhythmEditorStore.isDirty`가 정확히 이 목적을 위해 존재하지만 어떤 화면도 구독하지 않는다.
- **권장 수정**: `TopAppBar`에 `onBack` 연결, `isDirty === true`일 때 이탈 확인 다이얼로그. `@react-navigation`의 `beforeRemove` 이벤트를 사용한다.
- **수정 주체**: **Antigravity (UI) + Codex (isDirty 노출)**

### UX-005

- **Severity**: P1
- **영역**: 접근성 / 라이브러리 카드
- **파일 및 위치**: `apps/mobile/src/features/library/MeasureLibraryScreen.tsx:54`
- **문제**: 카드 열기가 `onTouchEnd`로 구현되어 있다.
  ```tsx
  <View style={{ flex: 1 }} onTouchEnd={() => model.openCard(card.id)}>
  ```
- **사용자 영향**: VoiceOver·TalkBack 사용자는 카드를 열 수 없다. 원시 터치 이벤트는 스크린리더가 활성화 가능한 요소로 인식하지 못하며, 포커스도 받지 못한다. 스크롤 도중 의도치 않은 활성화도 발생한다.
- **기술적 영향**: UI_CONTRACTS "Icon-only controls require an accessibility label", "All interactive controls meet the touchTarget.minimum" 정신에 반한다. 접근성 트리에서 이 요소가 사라진다.
- **권장 수정**: `TouchableOpacity` 또는 `Pressable` + `accessibilityRole="button"` + `accessibilityLabel={\`${card.title}, ${card.bpm} BPM, ${card.meterLabel}\`}`로 교체한다.
- **수정 주체**: **Claude** (수정 완료 — `REFACTORING_LOG.md` RF-002)

### A11Y-001

- **Severity**: P1
- **영역**: 접근성 / Safe Area
- **파일 및 위치**: `apps/mobile/src/components/TopAppBar.tsx:2, 50`, `BottomNavigation.tsx:2, 322`, `BottomSheet.tsx:2, 400`
- **문제**: `react-native`의 `SafeAreaView`를 사용한다. 이 컴포넌트는 **iOS 전용**이며 Android에서는 일반 `View`로 동작한다. `react-native-safe-area-context`가 설치되어 있고 `App.tsx`가 `SafeAreaProvider`를 마운트하고 있음에도 `useSafeAreaInsets()`가 어디에서도 사용되지 않는다.
- **사용자 영향**: Android 노치·펀치홀 기기에서 상단 앱바가 상태바에 가려진다. 제스처 내비게이션 기기에서 하단 탭이 홈 인디케이터와 겹친다. iOS에서도 하단 CTA(`paddingBottom: theme.spacing.xxl` 고정값)가 홈 인디케이터와 충돌할 수 있다.
- **기술적 영향**: Antigravity 핸드오프 문서 §2.다가 스스로 요청한 항목이며, 실제로는 적용되지 않았다.
- **권장 수정**: `react-native-safe-area-context`의 `SafeAreaView` 또는 `useSafeAreaInsets()`로 교체하고, 화면 하단 CTA 컨테이너에 `paddingBottom: Math.max(insets.bottom, theme.spacing.lg)`를 적용한다.
- **수정 주체**: **Antigravity**

### A11Y-002

- **Severity**: P1
- **영역**: 접근성 / 스크린리더 조작
- **파일 및 위치**: `apps/mobile/src/components/NumberStepper.tsx:59`
- **문제**: 컨테이너 `View`에 `accessibilityRole="adjustable"`과 `accessibilityValue`를 부여했으나 `accessibilityActions`(`increment`/`decrement`)와 `onAccessibilityAction` 핸들러가 없다.
- **사용자 영향**: VoiceOver 사용자가 "조절 가능"이라는 안내를 듣고 위/아래 스와이프를 해도 값이 바뀌지 않는다. 안내와 실제 동작이 불일치해 오히려 혼란을 준다. BPM은 이 앱에서 가장 자주 조작하는 값이다.
- **기술적 영향**: 내부 `TouchableOpacity` 두 개는 개별적으로 접근 가능하지만, `adjustable` 컨테이너가 이들을 그룹으로 감싸면서 탐색 순서가 모호해진다.
- **권장 수정**: `accessibilityActions={[{name:'increment'},{name:'decrement'}]}`와 핸들러를 추가하거나, `adjustable` 역할을 제거하고 두 버튼을 독립 노출한다. 전자를 권장한다.
- **수정 주체**: **Claude** (수정 완료 — `REFACTORING_LOG.md` RF-003)

### PRF-002

- **Severity**: P1
- **영역**: 성능 / 렌더링
- **파일 및 위치**: `apps/mobile/src/components/TunerGauge.tsx:18`
- **문제**: 렌더 함수 본문에서 `Animated.Value` ref의 `.interpolate()`를 호출한다. eslint `react-hooks/refs`가 오류로 보고한다.
  ```tsx
  const animatedCents = useRef(new Animated.Value(cents)).current;
  const translateX = animatedCents.interpolate({ ... });   // 렌더 중 ref 접근
  ```
- **사용자 영향**: 현재 시각적 증상은 관찰되지 않는다(값이 안정적이므로). 그러나 튜너 게이지는 초당 수십 회 갱신되는 컴포넌트이며, React Compiler·Strict Mode 하에서 보간이 재생성되어 애니메이션이 끊길 위험이 있다.
- **기술적 영향**: CI lint 게이트를 붉게 만드는 원인 중 하나다.
- **권장 수정**: `useMemo`로 보간을 감싸 렌더 중 ref 읽기를 제거한다. `translateX`는 네이티브 드라이버 지원 속성이므로 `useNativeDriver: true`는 유지 가능하다.
- **수정 주체**: **Claude** (수정 완료 — `REFACTORING_LOG.md` RF-004)

### PRF-003

- **Severity**: P1
- **영역**: 성능 / 메모이제이션
- **파일 및 위치**: `apps/mobile/src/components/BeatIndicator.tsx:7`, `RhythmTimeline.tsx:8`, `RhythmToken.tsx:7`
- **문제**: 재생 중 고빈도로 갱신되는 컴포넌트에 `React.memo`가 없다. 부모가 전달하는 `accentIndices={[0]}`, `onSelectToken={() => {}}` 등이 매 렌더마다 새 참조로 생성되어, memo를 적용하더라도 무효화된다.
- **사용자 영향**: 배선 후 beat 이벤트가 초당 수 회 도착하면 화면 전체가 리렌더링된다. 편집기에서는 960개 tick 뷰가 함께 재조정되어(§ PRF-001) 프레임 드롭이 확실시된다.
- **기술적 영향**: `UI_CONTRACTS.md` "Beat visuals can drop telemetry frames without affecting audio" — 오디오는 네이티브 소유이므로 안전하지만, UI 스레드 부하는 여전히 실재한다.
- **권장 수정**: `React.memo` 적용 + 부모에서 배열·콜백 안정화(`useMemo`/`useCallback` 또는 모듈 상수). 단, PRF-001을 먼저 해결하지 않으면 효과가 제한적이다.
- **수정 주체**: **Claude (memo) + Antigravity (부모 안정화)**

### SEC-002

- **Severity**: P1
- **영역**: 보안·개인정보 / 저장소
- **파일 및 위치**: `apps/mobile/src/infrastructure/settings/MmkvSettingsStore.ts:15-17`
- **문제**: 클래스 이름은 `MmkvSettingsStore`인데 구현은 `new Map<string, string>()`이다. 파일 내 주석이 "Temporary in-memory implementation for Expo Go UI testing"이라고 밝히고 있으나, **클래스 이름이 영속 저장을 약속한다.**
- **사용자 영향**: 배선 후 기본 BPM, 기준음 A4, 화면 켜짐 유지 설정이 앱 재시작마다 초기화된다.
- **기술적 영향**: `STATE_MODEL.md`가 "Small user defaults — 영속: MMKV"로 선언한 것과 실제 동작이 다르다. 이름이 사실과 다른 것이 더 위험하다 — 리뷰어와 미래의 구현자가 영속성을 가정한다. `react-native-mmkv` 의존성도 설치되어 있지 않다.
- **권장 수정**: 즉시 `InMemorySettingsStore`와 동일한 성격임이 드러나도록 이름을 바꾸거나(예: `EphemeralSettingsStore`), MMKV 의존성을 추가해 실제로 구현한다. `InMemorySettingsStore`가 이미 별도로 존재하므로 현재는 중복 구현 상태이기도 하다.
- **수정 주체**: **Codex** (이름은 인프라 계약 영역)

### TST-001

- **Severity**: P1
- **영역**: 테스트
- **파일 및 위치**: `apps/mobile/src/navigation/navigation.ui.test.tsx:13-17, 27-36`, `apps/mobile/src/features/screens.ui.test.tsx:54`
- **문제**: UI 테스트 5건이 실패한다(`BASELINE.md` §3). 원인은 Codex가 작성한 테스트가 **화면 카피 문자열**을 고정했는데 Antigravity가 카피를 새로 썼기 때문이다.
- **사용자 영향**: 간접적. 회귀 게이트가 붉은 상태로 유지되면 이후 실제 버그를 걸러내지 못한다.
- **기술적 영향**: `UI_CONTRACTS.md`의 "Immutable Architecture Contracts" 목록에 **화면 카피는 포함되어 있지 않다.** 라우트 이름·ViewModel 형태·도메인 계약만 불변이다. 따라서 카피 변경은 Antigravity의 정당한 권한 행사이며, **테스트 쪽이 낡았다.**
- **권장 수정**: 테스트가 카피가 아니라 `testID` 또는 접근성 라벨 같은 안정적 앵커를 검증하도록 변경한다. 그 편이 향후 카피 폴리싱마다 테스트가 깨지는 것을 막는다.
- **수정 주체**: **Claude** (수정 완료 — `REFACTORING_LOG.md` RF-005)

### LNT-001

- **Severity**: P1
- **영역**: 코드 품질
- **파일 및 위치**: `BASELINE.md` §2 표 참조
- **문제**: eslint 23 errors / 6 warnings.
- **사용자 영향**: 없음(직접적으로는).
- **기술적 영향**: `.github` 품질 게이트(`64a0202 ci(workflow): add repository quality gates`)를 통과하지 못한다. `no-explicit-any` 위반 중 `MeasureSetupScreen.tsx:80`은 실제 런타임 버그(§ UX-001)를 은폐하고 있었다.
- **권장 수정**: 전량 해소. `any`는 정확한 타입으로 대체하고, 아이콘 이름은 `React.ComponentProps<typeof Feather>['name']`로 좁힌다.
- **수정 주체**: **Claude** (수정 완료 — `REFACTORING_LOG.md` RF-006)

### AUD-003

- **Severity**: P1
- **영역**: 네이티브 계약 / 이벤트 빈도
- **파일 및 위치**: `packages/audio-contracts/src/types.ts:22-29`, `apps/mobile/src/native/specs/NativeMetronome.ts:39`
- **문제**: `BeatEvent`는 subdivision마다 JS 브릿지로 전달되는 구조이며, throttle·coalescing·drop 정책이 계약 어디에도 정의되어 있지 않다. 300 BPM · subdivision 4 · 4/4 기준 초당 20 이벤트다.
- **사용자 영향**: 배선 후 고 BPM에서 UI 지터가 발생할 수 있다. 오디오 자체는 네이티브 소유라 영향받지 않는다.
- **기술적 영향**: `DATA_FLOW.md`가 "No arrow returns from visual indicator state to native scheduling"으로 단방향을 보장하므로 구조는 안전하다. 남은 위험은 브릿지 부하와 리렌더 폭주뿐이며, 이는 § PRF-003과 결합해 증폭된다.
- **권장 수정**: 계약에 "네이티브는 프레임을 드롭할 수 있다"는 명시적 허용과 최대 발행 빈도(예: 최대 30Hz)를 문서화한다. JS 측은 `sequence` 기반으로 유실을 감지하되 보정하지 않는다.
- **수정 주체**: **Codex** — `ACR-004`

### TST-002

- **Severity**: P1
- **영역**: 테스트 / 커버리지 공백
- **파일 및 위치**: `packages/domain/src/`, `packages/audio-contracts/src/`
- **문제**: 지시된 P0 테스트 항목 중 "튜너 센트 계산"에 해당하는 **순수 함수가 코드베이스에 존재하지 않는다.** 센트·음 이름·A4 기준 주파수 변환은 전부 네이티브가 계산해 `PitchSample`로 전달하는 구조다(`types.ts:44-51`). 도메인·애플리케이션 어디에도 변환 로직이 없다.
- **사용자 영향**: 간접적. 튜너 정확도를 JS 층에서 검증할 방법이 없다.
- **기술적 영향**: **없는 API에 대한 테스트를 지어내지 않았다.** 이 항목은 "구현 부재로 테스트 불가"로 기록한다. 네이티브 구현 시 센트 계산은 네이티브 단위 테스트 대상이 된다.
- **권장 수정**: 두 가지 선택지 — (a) 네이티브가 주파수만 보내고 음 이름·센트 변환을 도메인 순수 함수로 옮겨 JS에서 테스트 가능하게 한다, (b) 네이티브에 남기고 플랫폼 테스트로 검증한다. (a)가 테스트 용이성 면에서 우수하나 네이티브 계약 변경이므로 Codex 판단이 필요하다.
- **수정 주체**: **Codex** — `ACR-005`

---

## P2 — 정확성·완성도

### DOM-001

- **Severity**: P2
- **영역**: 도메인 / 검증
- **파일 및 위치**: `packages/domain/src/validation.ts:76-84`
- **문제**: `occupiedTicks`를 이벤트 duration의 단순 합으로 계산한다. 이벤트가 겹칠 때 실제 점유 구간보다 큰 값이 되고, `remainingTicks`가 실제보다 작게(0으로 clamp) 보고된다.
- **사용자 영향**: 겹침 상태에서 "남은 박자" 표시가 틀린다. `RhythmEditorScreen`이 `capacityTicks - remainingTicks`를 진행률로 표시하므로 사용자에게 잘못된 수치가 보인다.
- **기술적 영향**: `status`는 `overlap`으로 올바르게 보고되므로 안전성 자체는 유지된다. 다만 `MeasureValidation`이 상호 모순된 정보를 담는다.
- **권장 수정**: 구간 합집합(union) 기반으로 계산하거나, `overlap` 상태에서는 `remainingTicks`를 `null`로 만들어 의미를 명확히 한다. 도메인 반환 타입 변경이므로 보고만 한다.
- **수정 주체**: **Codex 판단** — `ACR-006`

### DOM-002

- **Severity**: P2
- **영역**: 도메인 / 카운트 라벨
- **파일 및 위치**: `packages/domain/src/beats.ts:33-40`
- **문제**: subdivision ≥ 3일 때 라벨이 `+2`, `+3` 형태로 생성된다.
  ```ts
  subdivision === 2 ? "&" : `+${subdivisionIndex + 1}`;
  ```
- **사용자 영향**: PRD가 강조하는 "쉬운 리듬 말"과 어긋난다. 한국어 사용자에게 `+2`는 음악적 의미가 없다.
- **기술적 영향**: 라벨 문자열은 표현 계층 관심사인데 도메인이 소유하고 있다. 다국어·카피 변경 시 도메인을 건드려야 한다.
- **권장 수정**: 도메인은 `(beatIndex, subdivisionIndex)` 구조만 반환하고 라벨 문자열은 UI가 매핑한다. 최소한 셋잇단("트리-플-렛")·넷잇단 한국어 라벨을 정의한다.
- **수정 주체**: **Antigravity (카피) + Codex 판단 (책임 이동)**

### DOM-003

- **Severity**: P2
- **영역**: 도메인 / 복합 박자
- **파일 및 위치**: `packages/domain/src/beats.ts:4-14`
- **문제**: `calculateBeatPositions`가 6/8을 numerator=6 → **6박**으로 취급하고, `isPrimaryAccent`는 첫 박에만 부여한다. 음악적으로 6/8은 점4분음표 2박(강-약-약, 중강-약-약)이다.
- **사용자 영향**: 6/8 연습 시 박자 표시와 악센트가 음악적 관례와 다르게 들리고 보인다. 6/8을 명시적으로 지원한다고 선언한 제품에서 체감되는 문제다.
- **기술적 영향**: ADR-004는 tick 산술만 정의하고 박 그룹핑(beat grouping) 개념을 다루지 않는다. 복합 박자 지원은 도메인 모델 확장이다.
- **권장 수정**: `TimeSignature`에 `beatGrouping` 개념을 추가하거나, `calculateBeatPositions`에 복합 박자 규칙을 넣는다. 도메인 모델의 광범위한 변경이므로 보고만 한다.
- **수정 주체**: **Codex 판단** — `ACR-007`

### UX-006

- **Severity**: P2
- **영역**: UX / 마이크로카피
- **파일 및 위치**: `RhythmEditorScreen.tsx:57, 62`, `ScoreCropScreen.tsx:47`, `PitchConfidence.tsx:782`, `TopAppBar.tsx:58`, `BottomSheet.tsx:407`, `ImageCropToolbar.tsx:926, 934, 952`
- **문제**: 한국어 제품에 영어·개발자 문자열이 남아 있다.
  - 사용자에게 노출되는 placeholder: `(VisionKit Crop Image Placeholder: mock://cropped-measure)`, `(VisionKit Crop Area Placeholder)`
  - `"0/960 ticks"` — "tick"은 내부 단위이며 사용자 개념이 아니다
  - 접근성 라벨: `"Back"`, `"Close"`, `"Retry"`, `"Rotate"`, `"Confirm"`
  - 화면 텍스트: `"Confidence"`
- **사용자 영향**: 개발 중 산출물이 그대로 노출되어 신뢰를 잃는다. 스크린리더 사용자는 영어 라벨을 듣는다. "tick"은 PRD의 "전문 용어 회피" 방향과 충돌한다.
- **기술적 영향**: 없음.
- **권장 수정**: 전량 한국어화. tick 표시는 "4박 중 3박 채움" 같은 사용자 개념으로 대체한다. placeholder는 미구현 상태를 정직하게 알리는 안내 문구로 교체한다(§ 정직성 원칙).
- **수정 주체**: **Antigravity**

### UX-007

- **Severity**: P2
- **영역**: UX / 중복 표시
- **파일 및 위치**: `apps/mobile/src/features/editor/RhythmEditorScreen.tsx:62`
- **문제**: `<StatusBanner message={model.statusMessage} title={model.statusMessage} ... />` — 동일 문자열을 제목과 본문에 모두 전달해 같은 문장이 두 번 표시된다.
- **사용자 영향**: 시각적 중복, 스크린리더가 같은 문장을 두 번 읽는다.
- **기술적 영향**: 없음.
- **권장 수정**: `title`만 전달한다.
- **수정 주체**: **Claude** (수정 완료 — `REFACTORING_LOG.md` RF-007)

### A11Y-003

- **Severity**: P2
- **영역**: 접근성 / 색 대비
- **파일 및 위치**: `apps/mobile/src/design-system/theme.ts:154-159`
- **문제**: 상태 색상의 대비가 WCAG 기준에 미달한다 (라이트 테마 `background.canvas` `#F9FAFB` 기준 계산값).

  | 토큰             | 값        | 대비     | 기준                                       |
  | ---------------- | --------- | -------- | ------------------------------------------ |
  | `status.warning` | `#F59E0B` | 약 2.0:1 | 비텍스트 3:1 **미달**                      |
  | `status.success` | `#10B981` | 약 2.3:1 | 비텍스트 3:1 **미달**                      |
  | `status.error`   | `#EF4444` | 약 3.8:1 | 본문 4.5:1 **미달** (큰 텍스트 3:1은 충족) |
  | `status.info`    | `#3B82F6` | 약 3.7:1 | 본문 4.5:1 **미달**                        |

  이 색들은 `StatusBanner`의 아이콘·좌측 보더, `ErrorState`의 제목, `PitchConfidence`의 막대에 사용된다.

- **사용자 영향**: 저시력 사용자와 밝은 실외 환경에서 상태 구분이 어렵다. 특히 튜너의 신뢰도 막대는 색만으로 구분된다.
- **기술적 영향**: UI_CONTRACTS "Status implementations must distinguish info, success, warning, and error **without relying on color alone**"을 부분적으로만 만족한다. `StatusBanner`는 아이콘을 함께 쓰므로 양호하나, `PitchConfidence`는 색 외 단서가 없다.
- **권장 수정**: 상태 색을 어둡게 조정하거나(예: warning `#B45309`, success `#047857`), 텍스트·아이콘에 사용할 때만 별도 `onSurface` 변형 토큰을 둔다. `PitchConfidence`에 수치·텍스트 라벨을 추가한다.
- **수정 주체**: **Antigravity**

### A11Y-004

- **Severity**: P2
- **영역**: 접근성 / 모션 줄이기
- **파일 및 위치**: `apps/mobile/src/components/BeatIndicator.tsx:48-84`, `TunerGauge.tsx:10-16`, `MeasureProgress.tsx:626-632`, `PitchConfidence.tsx:761-767`
- **문제**: 디자인 토큰에 reduced-motion duration이 정의되어 있으나(`UI_CONTRACTS.md` "motion: duration, easing, and reduced-motion duration"), 어떤 컴포넌트도 `AccessibilityInfo.isReduceMotionEnabled()`를 구독하지 않는다.
- **사용자 영향**: 전정기관 장애가 있는 사용자에게 박자마다 반복되는 스케일 애니메이션(초당 최대 5회)이 불편을 유발한다.
- **기술적 영향**: UI_CONTRACTS "Reduced-motion settings replace movement with immediate or non-spatial feedback" 미충족.
- **권장 수정**: `useReducedMotion` 훅을 만들어 `theme.motion.durationReduced`로 전환하고, `BeatIndicator`는 스케일 대신 불투명도만 변경한다.
- **수정 주체**: **Antigravity**

### A11Y-005

- **Severity**: P2
- **영역**: 접근성 / Dynamic Type
- **파일 및 위치**: `apps/mobile/src/components/*` 전반
- **문제**: `allowFontScaling`을 명시한 곳이 없다(기본값 `true`이므로 확대는 동작한다). 그러나 고정 높이 컨테이너가 여럿 있다: `TopAppBar` `minHeight: 56`, `RhythmEditorScreen` 타임라인 `height: 120`, `imagePreview` `height: 100`, `MeasureProgress` `height: 8`.
- **사용적 영향**: OS 글자 크기를 최대로 키우면 앱바 제목이 잘리고(`numberOfLines={1}`), 타임라인 영역의 토큰 라벨이 넘친다.
- **기술적 영향**: 실기기 검증이 필요한 항목이며, 코드 수준에서는 위험 지점만 식별했다.
- **권장 수정**: 고정 높이를 `minHeight`로 바꾸고, 최대 글자 배율(`maxFontSizeMultiplier`)을 숫자 표시(`TempoDisplay`, `CountDisplay`)에만 제한적으로 적용한다.
- **수정 주체**: **Antigravity**

### SEC-003

- **Severity**: P2
- **영역**: 보안·개인정보 / 데이터 수명주기
- **파일 및 위치**: `apps/mobile/src/infrastructure/storage/SqliteMeasureCardRepository.ts:346-357`
- **문제**: `remove(id)`는 `measure_cards` 행만 삭제한다. `rhythm_events`는 `ON DELETE CASCADE`로 정리되지만, **`cropped_image_uri`가 가리키는 이미지 파일은 삭제되지 않는다.** 원본 이미지 보관 정책, 임시 파일 정리 정책도 코드·문서 어디에도 정의되어 있지 않다.
- **사용자 영향**: 카드를 삭제해도 악보 사진이 기기에 남는다. PRD Privacy의 "이미지는 기기에 남는다"는 약속과 별개로, **사용자가 삭제를 요청했는데 삭제되지 않는 것**이 문제다. 장기 사용 시 저장 공간도 누적된다.
- **기술적 영향**: 이미지 파이프라인이 아직 없어(§ IMG-001) 현재 실제 파일이 생성되지는 않는다. 구현 시점에 함께 설계해야 한다.
- **권장 수정**: 저장소 삭제 경로에 이미지 파일 정리를 포함하고, 크롭 중간 산출물의 임시 디렉터리 정리 정책을 문서화한다.
- **수정 주체**: **Codex** — `ACR-008`

### SEC-004

- **Severity**: P2 (긍정 확인)
- **영역**: 보안·개인정보
- **파일 및 위치**: 전체
- **문제**: 없음. 검증 결과:
  - 네트워크 호출 0건 (`fetch`, `XMLHttpRequest`, `axios` 등 미사용)
  - 분석·크래시 리포트 SDK 0건
  - `console.log` 등 로깅 호출 0건 → 파일 경로·민감 데이터 로그 유출 없음
  - `app.json`에 불필요한 권한 없음 (다만 필요한 권한도 없음, § SEC-001)
  - 오류 객체(`RepositoryError`, `ImageWorkflowError`)에 이미지·오디오 페이로드 미포함
- **기술적 영향**: PRD Privacy 요구를 현재 코드는 위반하지 않는다.
- **권장 수정**: 없음. 이미지·오디오 파이프라인 구현 시 재검증 필요.
- **수정 주체**: 해당 없음

### DOC-001

- **Severity**: P2
- **영역**: 문서
- **파일 및 위치**: `docs/design/`
- **문제**: 검수 기준으로 지정된 `docs/design/DESIGN_SYSTEM.md`, `docs/design/UX_FLOW.md`, `docs/design/SCREEN_SPEC.md`가 존재하지 않는다. `docs/design/`에는 `UI_CONTRACTS.md` 하나뿐이다.
- **사용자 영향**: 없음(간접적).
- **기술적 영향**: UX 플로우·화면 사양에 대한 합의된 기준이 없어, 리뷰는 PRD와 실제 코드만을 근거로 수행했다. 카피·레이아웃 판정의 권위 있는 출처가 없다.
- **권장 수정**: Antigravity가 자신의 설계 결정을 문서화한다. Claude가 코드를 역으로 문서화하면 소유권이 흐려지므로 대신 작성하지 않았다.
- **수정 주체**: **Antigravity**

### PRF-004

- **Severity**: P2
- **영역**: 성능 / 스타일 재생성
- **파일 및 위치**: `apps/mobile/src/components/AppButton.tsx:22-64`, `StatusBanner.tsx:112-144`, 그 외 `useMemo(() => StyleSheet.create(...))` 패턴 전반
- **문제**: `StyleSheet.create()`를 `useMemo` 안에서 호출한다. `StyleSheet.create`는 등록 기반 API이며, 컴포넌트 인스턴스마다·의존성 변경마다 새 스타일 시트를 등록한다. `AppButton`의 memo 의존성에는 `leadingIconName`이 빠져 있어 아이콘 유무 변경 시 `marginLeft`가 갱신되지 않는 미세 버그도 있다.
- **사용자 영향**: 현재 화면 규모에서는 체감되지 않는다.
- **기술적 영향**: 테마 객체가 안정적이므로 실질 재생성은 드물다. **측정 근거가 없으므로 지금 최적화하지 않는다.** `AppButton`의 누락된 의존성만 정확성 문제로 분류한다.
- **권장 수정**: 테마별 스타일 시트를 모듈 수준에서 1회 생성하는 팩토리 패턴으로 전환(측정 후). `AppButton` 의존성 배열에 `leadingIconName` 추가(즉시).
- **수정 주체**: **Claude (의존성 누락) + Antigravity (패턴 전환, 측정 후)**

---

## 요약 표

| ID       | Sev | 영역                   | 주체        | 상태                                      |
| -------- | --- | ---------------------- | ----------- | ----------------------------------------- |
| ARC-001  | P0  | 배선                   | Claude      | **부분 수정** (메트로놈 슬라이스, RF-011) |
| AUD-001  | P0  | 네이티브 오디오        | Codex       | 반환                                      |
| AUD-002  | P0  | JS 타이머 (긍정)       | —           | 통과                                      |
| IMG-001  | P0  | 이미지 파이프라인      | Codex       | 반환                                      |
| SEC-001  | P0  | 권한 선언              | Codex       | 반환                                      |
| EDT-001  | P0  | 편집기 입력 경로       | Codex+AG    | 반환                                      |
| EDT-002  | P0  | 팔레트 tick 단위       | AG+Codex    | 반환                                      |
| PRF-001  | P0  | 타임라인 960뷰         | Antigravity | 반환                                      |
| UI-001   | P1  | ThemeProvider 미마운트 | Claude      | **수정**                                  |
| UI-002   | P1  | BeatIndicator 하드코딩 | Claude      | **수정** (RF-011)                         |
| UI-003   | P1  | ticksPerBeat 하드코딩  | Codex+AG    | 반환                                      |
| UX-001   | P1  | CountMode 불일치       | Claude+AG   | **수정(타입)**                            |
| UX-002   | P1  | 박자표 2/4·3/4 누락    | Codex       | 반환                                      |
| UX-003   | P1  | 저장 CTA 부재          | 공동        | 반환                                      |
| UX-004   | P1  | 뒤로가기·draft 보호    | AG+Codex    | 반환                                      |
| UX-005   | P1  | onTouchEnd 접근성      | Claude      | **수정**                                  |
| A11Y-001 | P1  | SafeAreaView           | Antigravity | 반환                                      |
| A11Y-002 | P1  | adjustable 액션        | Claude      | **수정**                                  |
| PRF-002  | P1  | 렌더 중 ref            | Claude      | **수정**                                  |
| PRF-003  | P1  | memo 부재              | Claude+AG   | **부분 수정**                             |
| SEC-002  | P1  | MmkvSettingsStore 이름 | Codex       | 반환                                      |
| TST-001  | P1  | UI 테스트 5건 실패     | Claude      | **수정**                                  |
| LNT-001  | P1  | lint 23 errors         | Claude      | **수정**                                  |
| AUD-003  | P1  | beat 이벤트 정책       | Codex       | 반환                                      |
| TST-002  | P1  | 센트 계산 부재         | Codex       | 반환                                      |
| DOM-001  | P2  | occupiedTicks 왜곡     | Codex 판단  | 반환                                      |
| DOM-002  | P2  | 카운트 라벨            | AG+Codex    | 반환                                      |
| DOM-003  | P2  | 6/8 복합 박자          | Codex 판단  | 반환                                      |
| UX-006   | P2  | 영어·개발 문자열       | Antigravity | 반환                                      |
| UX-007   | P2  | StatusBanner 중복      | Claude      | **수정**                                  |
| A11Y-003 | P2  | 색 대비                | Antigravity | 반환                                      |
| A11Y-004 | P2  | 모션 줄이기            | Antigravity | 반환                                      |
| A11Y-005 | P2  | Dynamic Type           | Antigravity | 반환                                      |
| SEC-003  | P2  | 이미지 삭제 정책       | Codex       | 반환                                      |
| SEC-004  | P2  | 개인정보 (긍정)        | —           | 통과                                      |
| DOC-001  | P2  | 설계 문서 부재         | Antigravity | 반환                                      |
| PRF-004  | P2  | 스타일 재생성          | Claude+AG   | **부분 수정**                             |
