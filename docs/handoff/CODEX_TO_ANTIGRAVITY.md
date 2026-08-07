# Codex to Antigravity Handoff

## 시작 전에

다음 순서로 읽습니다.

1. `docs/product/PRD.md`
2. `docs/GITHUB_WORKFLOW_RULES.md`
3. `docs/architecture/ARCHITECTURE.md`
4. `docs/architecture/DATA_FLOW.md`
5. `docs/architecture/STATE_MODEL.md`
6. `docs/design/UI_CONTRACTS.md`

Antigravity 작업 브랜치는 `feat/ui-*`, `feat/design-system-*`, `feat/ux-*` 중 하나를 사용합니다. 구조 문제가 보이면 Codex-owned 파일을 직접 바꾸지 않고 `docs/handoff/ANTIGRAVITY_ISSUES.md`에 기록합니다.

## 변경하면 안 되는 계약

- `packages/domain`의 Tick 단위, 타입, 편집 함수 결과, 검증 상태
- `packages/audio-contracts`의 `NativeMetronome`, `NativeTuner`, config/event/state 타입
- `apps/mobile/src/application`의 store 경계와 repository/settings/image port
- `apps/mobile/src/infrastructure`의 SQLite schema와 adapter 책임
- `apps/mobile/src/native/specs`의 module 이름, method, payload
- `apps/mobile/src/navigation/types.ts`의 route 이름과 parameter 타입
- 각 `viewModel.ts`가 노출하는 데이터·action 의미
- beat 이벤트가 시각화 전용이며 다음 소리를 예약하지 않는다는 규칙
- editor draft와 persisted card를 explicit save 전까지 분리하는 규칙

계약 변경이 필요하면 `ANTIGRAVITY_ISSUES.md`에 근거와 필요한 최소 변경을 기록합니다. Native API, domain model, storage schema, navigation framework 변경은 ADR 또는 architecture review가 필요합니다.

## 자유롭게 변경 가능한 UI 영역

- `apps/mobile/src/features/*/*Screen.tsx`의 화면 구성과 시각적 표현
- `apps/mobile/src/components`의 기반 컴포넌트 구현
- 새 `apps/mobile/src/design-system` 내부 구현
- `packages/design-tokens` schema를 만족하는 실제 light/dark token 값
- loading/empty/error/permission 상태의 레이아웃과 쉬운 마이크로카피
- 접근성 label, focus order, dynamic type 대응, touch target
- 사용자 설정을 존중하는 motion과 reduced-motion 표현

화면은 ViewModel action만 호출해야 합니다. SQLite, MMKV, TurboModule 또는 domain mutation을 JSX 안에서 직접 호출하지 않습니다. Drag-and-drop을 추가하더라도 동일 기능의 탭 입력 경로를 유지합니다.

## 화면별 입력 Props와 상태

모든 화면은 `viewModel?: <Screen>ViewModel` 하나를 받습니다. 생략하면 deterministic preview ViewModel이 사용됩니다.

| 화면                   | Navigation input          | ViewModel 입력                                           | 명시 상태                                                                                                             |
| ---------------------- | ------------------------- | -------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------- |
| `PracticeHomeScreen`   | 없음                      | 최근 카드, 시작/보관함/설정/카드 열기 action             | `loading`, `empty`, `ready`, `error`                                                                                  |
| `ScoreCaptureScreen`   | 없음                      | message, 촬영/갤러리/설정/취소 action                    | `idle`, `capturing`, `permission-denied`, `permission-blocked`, `error`                                               |
| `ScoreCropScreen`      | `sourceImageUri: string`  | image URI, 회전, rotate/retry/confirm/cancel             | `ready`, `processing`, `error`                                                                                        |
| `MeasureSetupScreen`   | `croppedImageUri: string` | title, BPM, meter, count mode, 설정/계속 action          | `errorMessage` 유무                                                                                                   |
| `RhythmEditorScreen`   | `draftId: string \| null` | capacity/remaining ticks, token, add/fill/preview action | `valid`, `incomplete`, `overflow`, `overlap`, `error`                                                                 |
| `PracticePlayerScreen` | `cardId: string`          | title, BPM, current beat, playback/retry action          | `idle`, `preparing`, `playing`, `paused`, `suspended`, `error`                                                        |
| `MetronomeScreen`      | root tab                  | BPM, meter, current beat, tempo/play/retry action        | `idle`, `preparing`, `playing`, `paused`, `suspended`, `error`                                                        |
| `TunerScreen`          | root tab                  | note/frequency/cents/message, start/stop action          | `idle`, `preparing`, `listening-no-input`, `listening-unstable`, `listening-stable`, `denied`, `interrupted`, `error` |
| `MeasureLibraryScreen` | 없음                      | cards, message, open/delete/retry action                 | `loading`, `empty`, `ready`, `error`                                                                                  |
| `SettingsScreen`       | 없음                      | BPM/A4/screen-awake values와 변경 action                 | message 유무                                                                                                          |

정확한 field 이름은 각 화면 옆 `viewModel.ts`가 단일 기준입니다. Route parameter는 네비게이션 식별·초기화에 사용하고, 변경 가능한 flow 데이터 전체를 route에 복제하지 않습니다.

## 기반 컴포넌트 계약

`@hanmadi/design-tokens`가 다음 Props를 노출합니다: `AppButton`, `IconButton`, `BottomNavigation`, `BottomSheet`, `SegmentedControl`, `NumberStepper`, `TempoDisplay`, `BeatIndicator`, `RhythmToken`, `RhythmTimeline`, `StatusBanner`, `PermissionState`, `EmptyState`, `ErrorState`, `LoadingState`.

현재 `apps/mobile/src/components/primitives.tsx`는 화면 이동과 테스트를 위한 최소 구현입니다. 이름과 Props 의미를 유지하는 한 교체할 수 있습니다. `BeatIndicator`는 event를 표시할 수 있지만 오디오를 schedule하면 안 됩니다.

## Mock 데이터와 UI Preview

화면 preview fixture는 각 `create<Screen>PreviewViewModel(overrides)` 함수로 실행합니다. 특정 상태는 테스트처럼 override합니다.

```ts
createTunerPreviewViewModel({
  status: "listening-no-input",
  message: "악기 소리를 내주세요.",
});
```

UI 계약 테스트:

```bash
npm ci
npm run test:ui
```

Custom Development Build에서 preview 화면 확인:

```bash
npm run ios       # 또는 npm run android로 개발 앱 최초 설치
npm start         # 설치된 개발 앱에 Metro 연결
```

Storybook은 현재 도입하지 않았습니다. 별도 UI 의존성을 추가하기 전에 `docs/handoff/ANTIGRAVITY_ISSUES.md`에 목적·New Architecture 호환성·bundle/native 영향을 기록하십시오. 현재 UI Preview의 기준은 기본 ViewModel을 쓰는 앱 네비게이션과 RNTL 테스트입니다.

오디오 mock은 `createAudioAdapters({ mode: 'mock' })`로만 선택합니다. production native binding 누락 시 mock으로 자동 대체되지 않습니다. 이미지 mock은 `InMemoryImageWorkflowGateway`를 사용합니다.

## 알려진 제약과 미구현 네이티브 기능

- iOS AVAudioEngine/AVAudioPlayerNode scheduler 미구현
- Android Oboe C++ scheduler 미구현
- 두 플랫폼의 오디오 route/interruption 실제 연결 미구현
- 네이티브 마이크 입력과 pitch detector 미구현
- VisionKit/ML Kit 캡처·크롭 adapter 미구현
- 화면 ViewModel의 production composition 및 실제 repository/native 연결 미구현
- 드래그앤드롭 gesture 구현 미구현; 탭 기반 action 골격만 존재
- Storybook 미도입
- 로컬 환경에 CocoaPods, 사용 가능한 Xcode/JDK가 없어 플랫폼 빌드 미검증
- `npm audit`의 moderate 경고는 Expo 빌드 도구chain에 있으며 자동 downgrade fix는 적용하지 않음
- `npm run native:prebuild`는 native 디렉터리를 갱신할 수 있으므로 UI 작업 중 실행하지 않음

이 항목들은 mock으로 완료 처리하지 않습니다. 세부 현황은 `apps/mobile/src/native/IMPLEMENTATION_STATUS.md`를 확인합니다.

## Antigravity의 정확한 다음 작업

1. `packages/design-tokens` schema를 구현하는 light/dark theme 값을 정의합니다.
2. `primitives.tsx`를 UI 계약의 기반 컴포넌트 구현으로 교체합니다.
3. Capture → Crop → Setup → Editor → Player 순서로 화면 markup을 교체합니다.
4. 각 화면에 loading/empty/error/permission/suspended 상태를 구현합니다.
5. RhythmTimeline에 탭 입력을 먼저 유지하고 drag-and-drop을 보조 경로로 추가합니다.
6. `BeatIndicator`가 native telemetry만 소비하는지 확인합니다.
7. Dynamic Type, screen reader label, focus order, 최소 touch target, reduced motion을 검증합니다.
8. 기존 `npm run test:ui`를 상태별로 확장하되 domain/native 계약 기대값을 UI 테스트에 복제하지 않습니다.
9. 필요한 구조 변경은 `docs/handoff/ANTIGRAVITY_ISSUES.md`에 기록합니다.

## 인수 조건

- 모든 화면 route가 계속 render됨
- ViewModel 없이 preview render 가능
- 모든 명시 상태가 시각·텍스트로 구분됨
- drag 이외의 tap 입력 가능
- component가 domain/storage/native를 직접 호출하지 않음
- lint, typecheck, unit, UI test, export build 통과
- mock/native 미구현 상태를 실제 기능으로 표시하지 않음
