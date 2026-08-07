# Refactoring Log

Claude가 **실제로 수정한 내역**만 기록한다. 리뷰 결과는 `REVIEW_REPORT.md`에 분리되어 있다.

수정 원칙: 도메인 모델·네이티브 계약·저장 스키마·네비게이션 구조·제품 플로우를 바꾸지 않는 안전한 로컬 변경만 수행했다. 그 외는 `ARCHITECTURE_CHANGE_REQUESTS.md`로 반환했다.

---

## RF-001 — ThemeProvider를 앱 트리에 마운트 (UI-001)

- **[변경 전 문제]** `ThemeProvider`가 정의만 되어 있고 어디에서도 렌더링되지 않았다. `apps/mobile/App.tsx`가 import조차 하지 않아, 모든 `useTheme()` 호출이 `createContext(lightTheme)`의 기본값을 반환했다. `darkTheme`과 `useColorScheme()` 구독이 죽은 코드였고 OS 다크 모드가 무시됐다.
- **[변경 내용]** `apps/mobile/App.tsx`에서 `<RootNavigator />`와 `<StatusBar />`를 `<ThemeProvider>`로 감쌌다.
- **[동작 보존 근거]** 라이트 모드에서는 컨텍스트 기본값(`lightTheme`)과 Provider 값이 동일한 객체이므로 렌더 결과가 완전히 같다. 다크 모드에서만 동작이 달라지며, 이는 `UI_CONTRACTS.md`가 요구한 동작을 복원한 것이다. `SafeAreaProvider`는 바깥에 유지해 safe-area 계산 순서를 바꾸지 않았다.
- **[추가 테스트]** 없음. 기존 UI 테스트 13건이 컴포넌트를 직접 렌더링하므로 `App.tsx` 경로를 덮지 않는다. 다크 테마 렌더 테스트는 `TEST_GAP_REPORT.md` P2 항목으로 남겼다.
- **[검증 결과]** lint 0, typecheck 통과, vitest 76 통과, jest 13 통과, `expo export` ios/android 성공.

## RF-002 — 라이브러리 카드를 접근 가능한 버튼으로 교체 (UX-005)

- **[변경 전 문제]** `MeasureLibraryScreen.tsx:54`가 `<View onTouchEnd={...}>`로 카드 열기를 구현했다. 원시 터치 이벤트는 접근성 트리에 활성화 가능한 요소로 노출되지 않아 VoiceOver·TalkBack 사용자가 저장된 마디를 열 수 없었다. 스크롤 중 의도치 않은 활성화도 발생한다.
- **[변경 내용]** `TouchableOpacity` + `onPress` + `accessibilityRole="button"` + `accessibilityLabel={\`${card.title}, ${card.bpm} BPM, ${card.meterLabel}\`}`로 교체했다. `style={{ flex: 1 }}`을 유지해 레이아웃을 보존했다.
- **[동작 보존 근거]** 시각적 레이아웃 동일(`flex: 1` 유지, 자식 `Text` 구조 불변). 터치 동작은 `onTouchEnd` → `onPress`로 바뀌며, 후자가 눌림 취소·스크롤 판별을 올바르게 처리한다. 삭제 버튼(`IconButton`)은 형제 요소이므로 영향 없다.
- **[추가 테스트]** 없음(라이브러리 화면 UI 테스트가 기존에 없음). 접근성 라벨 단언 테스트는 `TEST_GAP_REPORT.md`에 P2로 기록.
- **[검증 결과]** lint 0, typecheck 통과, jest 13 통과, 빌드 성공.

## RF-003 — NumberStepper 스크린리더 조작 액션 구현 (A11Y-002)

- **[변경 전 문제]** `accessibilityRole="adjustable"`과 `accessibilityValue`를 선언했으나 `accessibilityActions`와 `onAccessibilityAction`이 없었다. VoiceOver가 "조절 가능"이라 안내한 뒤 스와이프해도 값이 바뀌지 않아, 안내와 실제 동작이 불일치했다. BPM은 이 앱에서 가장 자주 조작하는 값이다.
- **[변경 내용]** 컨테이너 `View`에 `accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}`와 `onAccessibilityAction` 핸들러를 추가하고, 기존 `handleIncrement`/`handleDecrement`를 그대로 호출하도록 했다. `accessibilityState={{ disabled: isDisabled }}`도 함께 추가했다.
- **[동작 보존 근거]** 시각 동작·터치 동작은 전혀 바뀌지 않았다. 두 핸들러는 기존 함수를 재사용하므로 `minimum`/`maximum` 클램프와 `canDecrement`/`canIncrement` 가드가 동일하게 적용된다. 추가된 것은 접근성 액션 경로뿐이다.
- **[추가 테스트]** 없음. RNTL의 `fireEvent`로 접근성 액션을 직접 발화하는 테스트는 가능하나, 스테퍼 전용 UI 테스트 파일이 없어 신규 파일 생성을 피했다.
- **[검증 결과]** lint 0, typecheck 통과, jest 13 통과.

## RF-004 — 애니메이션 값의 렌더-중 ref 접근 제거 (PRF-002)

- **[변경 전 문제]** `TunerGauge`, `BeatIndicator`, `MeasureProgress`, `PitchConfidence`가 `useRef(new Animated.Value(x)).current` 패턴으로 렌더 본문에서 ref를 읽고, `TunerGauge`·`MeasureProgress`·`PitchConfidence`는 렌더 중에 `.interpolate()`를 호출해 매 렌더마다 새 보간 노드를 만들었다. eslint `react-hooks/refs`가 오류로 검출했다(총 12건).
- **[변경 내용]**
  - `useRef(new Animated.Value(x)).current` → `useState(() => new Animated.Value(x))[0]` (지연 초기화, 렌더 중 ref 접근 없음)
  - `.interpolate(...)` 호출을 `useMemo(..., [animatedValue])`로 감쌈
  - 각 `useEffect` 의존성 배열에 애니메이션 값을 추가해 `exhaustive-deps` 경고 4건 해소
- **[동작 보존 근거]** `useState`의 지연 초기화는 `useRef`와 동일하게 마운트 시 1회만 실행되며 이후 안정적인 참조를 유지한다. 값 자체가 안정적이므로 `useMemo`의 보간 노드도 마운트 시 1회 생성되며, 애니메이션 대상(`transform`/`opacity`/`width`)과 `useNativeDriver` 설정은 그대로다. 결과적으로 렌더링 산출물이 동일하다.
- **[추가 테스트]** 없음. `screens.ui.test.tsx`의 튜너 테스트가 `TunerGauge` 렌더 경로를 통과하며, 회귀 없이 계속 통과한다.
- **[검증 결과]** lint 0(해당 규칙 위반 12 → 0), typecheck 통과, jest 13 통과, 빌드 성공.

## RF-005 — UI 테스트 앵커를 카피에서 계약으로 전환 (TST-001)

- **[변경 전 문제]** UI 테스트 5건이 실패했다. 원인은 Codex 테스트가 화면 카피 문자열을 고정했는데 Antigravity가 카피를 새로 썼기 때문이다. `docs/design/UI_CONTRACTS.md`의 "Immutable Architecture Contracts" 목록에 **화면 카피는 없다** — 라우트 이름·ViewModel 형태·도메인 계약만 불변이다. 따라서 카피 변경은 Antigravity의 정당한 권한이며 테스트 쪽이 낡았다고 판단했다.
- **[변경 내용]**
  - `navigation.ui.test.tsx`: 화면 카피 대신 **라우트 등록 자체**를 검증하도록 재작성. `createNavigationContainerRef`로 `getCurrentRoute()?.name`이 `initialRouteName`과 일치하는지 확인한다. 탭 전환은 `getByRole("tab", { name, selected: true })`로 접근성 상태를 검증한다.
  - `screens.ui.test.tsx`: `getByText("쉼표로 채우기")`(완전 일치) → `getByRole("button", { name: /쉼표로 채우기/ })`(역할 + 부분 일치).
  - 두 파일 상단에 이 결정의 근거를 주석으로 남겼다.
- **[동작 보존 근거]** 프로덕션 코드는 한 줄도 바뀌지 않았다. 테스트가 검증하는 **의도**("8개 라우트가 등록되어 렌더된다", "탭 3개를 오갈 수 있다", "미완성 마디에서 쉼표 채우기를 제공한다")는 그대로이며, 앵커만 카피에서 라우트 이름·접근성 역할로 옮겼다. 오히려 접근성 역할을 단언하게 되어 검증 강도가 올라갔다.
- **[추가 테스트]** 없음(기존 13건 재작성).
- **[검증 결과]** jest 13/13 통과 (기준선 8/13).

## RF-006 — lint 오류 23건 해소 (LNT-001)

- **[변경 전 문제]** eslint 23 errors / 6 warnings. CI 품질 게이트를 통과할 수 없었고, 그중 `MeasureSetupScreen.tsx:80`의 `any`는 실제 런타임 버그를 은폐하고 있었다(RF-010 참조).
- **[변경 내용]**

  | 파일                                                              | 변경                                                                                                                                                                                 |
  | ----------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
  | `components/featherIcon.ts` (신규)                                | `FeatherIconName` 타입과 `toFeatherIconName()` 헬퍼 추가. 디자인 토큰이 아이콘 이름을 `string`으로 타이핑하는 것은 렌더러 비의존성을 위한 의도적 선택이므로, 좁히기를 한 곳에 모았다 |
  | `AppButton` / `IconButton` / `BottomNavigation` / `RhythmPalette` | `name={x as any}` → `name={toFeatherIconName(x)}`                                                                                                                                    |
  | `RhythmToken` / `SoundLayerToggle` / `TunerGauge`                 | `fontWeight: ... as any` → 캐스팅 제거. `TypographyStyleToken.fontWeight`가 이미 RN이 받는 리터럴 유니온이므로 캐스팅이 불필요했다                                                   |
  | `RhythmTimeline`                                                  | 미사용 `onMoveToken` → `onMoveToken: _onMoveToken`. 드래그 미구현(EDT-001)을 가리키는 주석을 남겼다                                                                                  |
  | `RhythmEditorScreen`                                              | 미사용 `Image` import 제거                                                                                                                                                           |
  | `RootNavigator`                                                   | 모듈 본문 중간의 `import { BottomNavigation }`을 최상단으로 이동                                                                                                                     |
  | `packages/design-tokens/src/components.ts`                        | 미사용 `PropsWithChildren` import 제거                                                                                                                                               |
  | `AppButton`                                                       | `useMemo` 의존성 배열에 누락된 `leadingIconName` 추가 (PRF-004)                                                                                                                      |

- **[동작 보존 근거]** `as any` 제거는 전부 런타임 값이 아니라 타입 표현만 바꾼다(`toFeatherIconName`은 캐스팅 함수이며 값을 그대로 반환). 미사용 import 제거와 import 위치 이동은 런타임 의미가 없다. `AppButton`의 의존성 추가는 **버그 수정**이다 — 기존에는 `leadingIconName` 유무가 바뀌어도 텍스트의 `marginLeft`가 갱신되지 않았다.
- **[추가 테스트]** 없음.
- **[검증 결과]** eslint 0 errors / 0 warnings, typecheck 통과.

## RF-007 — StatusBanner 문구 중복 제거 (UX-007)

- **[변경 전 문제]** `RhythmEditorScreen.tsx:62`가 `<StatusBanner message={model.statusMessage} title={model.statusMessage} />`로 같은 문자열을 두 슬롯에 전달해, 같은 문장이 화면에 두 번 표시되고 스크린리더가 두 번 낭독했다.
- **[변경 내용]** `message` prop을 제거하고 `title`만 전달한다.
- **[동작 보존 근거]** `StatusBannerProps.message`는 선택 prop이며, `StatusBanner`는 `{message && <Text>}` 로 조건부 렌더링한다. 제거 시 두 번째 `Text`가 사라질 뿐 첫 번째(제목)는 그대로 표시된다. 상태 아이콘·색상·레이아웃은 `status` prop이 결정하므로 불변이다.
- **[추가 테스트]** 없음.
- **[검증 결과]** jest 13 통과(편집기 테스트 포함), 빌드 성공.

## RF-008 — 고빈도 컴포넌트 메모이제이션 (PRF-003)

- **[변경 전 문제]** 재생 중 매 beat마다 갱신되는 `BeatIndicator`(및 내부 `BeatDot`), 편집기의 `RhythmTimeline`·`RhythmToken`에 `React.memo`가 없었다.
- **[변경 내용]** 네 컴포넌트를 `memo(function Name(...))` 형태로 감쌌다. 명명 함수를 유지해 React DevTools 표시 이름과 스택 트레이스를 보존했다.
- **[동작 보존 근거]** `memo`는 얕은 props 비교만 추가하며 렌더 로직을 바꾸지 않는다. props가 바뀌면 이전과 동일하게 리렌더된다. 네 컴포넌트 모두 내부 상태(`useState` 애니메이션 값)와 컨텍스트(`useTheme`)를 사용하는데, memo는 이 둘의 갱신을 막지 않는다.
- **[한계 — 정직한 기록]** **현재 이 변경의 실효는 제한적이다.** 부모가 `accentIndices={[0]}`(새 배열), `onSelectToken={() => {}}`(새 함수)를 매 렌더마다 생성하므로 얕은 비교가 항상 실패한다. 부모 측 안정화는 ViewModel 배선(ARC-001)과 함께 이뤄져야 의미가 있어 여기서는 수행하지 않았다. 이 항목은 "성능이 개선되었다"가 아니라 **"개선의 전제 조건을 갖췄다"**로 읽어야 한다.
- **[추가 테스트]** 없음.
- **[검증 결과]** jest 13 통과, 빌드 성공.

## RF-009 — P0/P1 테스트 보강 (TST-002 외)

- **[변경 전 문제]** 지시된 P0 항목 중 2/4·3/4 tick 계산, BPM 경계값, subdivision·accent 검증, 반개구간 경계, 권한 blocked 전이, 편집기 draft 복구, 플로우 가드가 미커버였다.
- **[변경 내용]** 기존 테스트 파일에 추가(신규 파일 없음):

  | 파일                                                   | 추가 | 내용                                                                                                                                                                                                                                                                                                                    |
  | ------------------------------------------------------ | ---: | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
  | `packages/domain/src/domain.test.ts`                   |  +10 | 2/4·3/4·4/4·6/8 capacity와 ticksPerBeat, 분수/음수 numerator 거부, 변조된 `TimeSignature` 거부, 3/4 박 위치, 6/8 카운트 라벨 간격, 나누어떨어지지 않는 subdivision 거부, 마디 경계에 정확히 닿는 이벤트 허용, 1 tick 초과 거부, 인접 이벤트의 경계 공유가 겹침이 아님, 흩어진 여러 갭의 일괄 쉼표 채우기                |
  | `packages/audio-contracts/src/audioContracts.test.ts`  |   +9 | BPM 30/300 허용·29/301/NaN/Infinity 거부, accent 배열 길이 = numerator × subdivision 강제, 비양수·분수 subdivision 거부, 미지원 denominator·공백 soundId 거부, 범위 밖 BPM 갱신이 상태를 바꾸지 않음, 기준 주파수 400/480 허용·399/481/NaN 거부, 역전·비양수 분석 범위 거부, listening 중 범위 밖 기준 주파수 변경 거부 |
  | `apps/mobile/src/application/applicationState.test.ts` |   +7 | denied(재요청 가능) vs blocked 구분, 개별 권한 reset 격리, draft discard가 baseline 복원(참조 분리 확인), baseline 없을 때 draft 초기화, markSaved가 새 baseline 채택, 단계 선행 조건 위반 시 예외, 크롭 실패가 소스·단계를 보존하고 재시도 시 복구, reset이 전 단계 초기화                                             |

- **[동작 보존 근거]** 테스트만 추가했다. 프로덕션 코드 변경 없음.
- **[검증 결과]** vitest **50 → 76 tests**, 전부 통과. **기존 50건 중 실패로 전환된 것은 없다.**
- **[의도적 미작성]** 튜너 센트 계산 테스트는 작성하지 않았다. 해당 순수 함수가 코드베이스에 존재하지 않기 때문이다(센트·음 이름 변환은 전부 네이티브 내부). 없는 API에 대한 테스트를 지어내지 않았고, `ACR-005`로 Codex에 반환했다.

## RF-010 — CountMode 타입 강제로 저장 실패 버그 차단 (UX-001)

- **[변경 전 문제]** `MeasureSetupScreen`의 "세는 방법" 선택지가 도메인 `CountMode`에 없는 값을 사용했다.
  ```tsx
  { label: "리듬 말", value: "syllable" }    // 도메인은 "rhythm"
  { label: "타악기", value: "percussion" }   // CountMode에 없음 — percussion은 InstrumentMode 개념
  onChange={(val: any) => model.selectCountMode(val)}   // any가 컴파일 오류를 은폐
  ```
  배선 후 이 값이 저장되면 `SqliteMeasureCardRepository.parseCountMode`가 `RepositoryError("corrupt", "Invalid count mode: syllable")`을 던진다. `any` 캐스팅이 컴파일 타임 방어를 제거한 상태였다.
- **[변경 내용]** 옵션을 `readonly SegmentOption<CountMode>[]` 타입의 모듈 상수 `COUNT_MODE_OPTIONS`로 추출하고, `<SegmentedControl<CountMode>>`로 제네릭을 명시했으며, `onChange={model.selectCountMode}`로 `any` 래퍼를 제거했다. 값은 도메인 유니온 내로 교정했다:

  | 이전                    | 이후                          |
  | ----------------------- | ----------------------------- |
  | `숫자` / `number`       | `숫자` / `number` (변경 없음) |
  | `리듬 말` / `syllable`  | `리듬 말` / `rhythm`          |
  | `타악기` / `percussion` | `둘 다` / `both`              |

- **[동작 보존 근거]** 현재 `model.selectCountMode`는 preview mock의 no-op이므로 **관측 가능한 동작 변화가 없다.** 선택지 개수(3개)와 앞의 두 라벨은 유지했다. 컴파일러가 이제 잘못된 값을 거부하므로 같은 종류의 버그가 재발할 수 없다. 상수를 모듈 수준으로 올려 매 렌더 배열 재생성도 함께 제거됐다.
- **[⚠ 카피 결정 — Antigravity 확인 필요]** 세 번째 라벨을 "타악기" → "둘 다"로 바꿨다. 카피는 Antigravity 소유이므로 임의 변경을 피하는 것이 원칙이나, **기존 라벨이 사실과 달랐다** — 타악기 소리는 `InstrumentMode`/`PercussionSound` 개념이며 `CountMode`에 대응 값이 없다. 유효한 값 중 `both`(숫자 + 리듬 말 동시)를 선택하고 라벨을 그에 맞췄다. 최종 문구는 Antigravity가 확정해야 한다.
- **[추가 테스트]** 없음. 이 오류는 이제 **타입 시스템이 잡는다** — 잘못된 값을 넣으면 `tsc`가 실패하므로 런타임 테스트보다 강한 보증이다.
- **[검증 결과]** typecheck 통과(제네릭 명시 후에도 오류 없음), lint 0, jest 13 통과, 빌드 성공.

---

# 2차 — Walking Skeleton 배선

> 1차 검수 이후 사용자 승인에 따라 범위를 확대했다: Claude가 Codex 영역(application/native 배선)을 직접 수행한다. 도메인 모델·저장 스키마 변경과 제품 플로우 결정은 여전히 사전 확인 대상이다.

## RF-011 — 메트로놈 수직 슬라이스 배선 (ARC-001 부분 해소, UI-002 해소)

- **[변경 전 문제]** 10개 화면 전부가 `create*PreviewViewModel()` no-op mock에 붙어 있어 Application 층 전체가 프로덕션 경로에서 호출되지 않았다. 아키텍처가 문서상으로만 존재했고, 배선 시 드러날 계약 불일치를 검증할 방법이 없었다.

- **[변경 내용]**

  **Composition root (신규 `apps/mobile/src/app/`)**

  | 파일                       | 역할                                                                                                                                                                                                     |
  | -------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
  | `audioMode.ts`             | `EXPO_PUBLIC_AUDIO_MODE`로 `"mock" \| "native"` 결정. **기본값 `native`** — 설정 누락이 조용한 mock 폴백이 되지 않게 한다                                                                                |
  | `createAppContainer.ts`    | 어댑터·스토어 1회 구성. `NativeAudioUnavailableError`를 예외가 아니라 `AudioResolution = {status:"ready"} \| {status:"unavailable", reason}` **값**으로 표현해 앱이 정상 기동하되 정직하게 상태를 알린다 |
  | `AppContainerProvider.tsx` | React context. 테스트·프리뷰가 자체 컨테이너를 주입 가능. `loadNativeAudioBindings()`(React Native 의존)를 여기서만 호출해 컨테이너를 Node 환경에서 테스트 가능하게 유지                                 |

  **ViewModel (신규 `features/metronome/useMetronomeViewModel.ts`)**

  - `useStore(playbackStore, selector)`로 **필드 단위 구독** (`status`, `error` 각각)
  - 박자: `createTimeSignature(4,4)` + `calculateBeatPositions` → `beatCount` / `accentIndices` / `MetronomeConfig.accents` 전부 도메인에서 파생
  - BPM: `SettingsStore` 포트에서 시드·기록. 계약 범위(30–300)로 클램프
  - **BPM 변경 시 `updateBpm` 호출, `start` 재호출 없음** — 재시작이 곧 위상 오차이므로(ADR-002) 테스트로 고정했다
  - `currentBeatIndex`: 훅 로컬 state. `useEffect` 구독 + **cleanup에서 반드시 `subscription.remove()`**
  - 언마운트 시 `metronome.stop()` + `playbackStore.reset()`
  - mock 모드일 때 "미리보기 모드입니다. 실제 소리와 박자 표시는 동작하지 않습니다." 안내 노출 — mock을 구현으로 오인하지 않게 한다

  **화면 배선**

  - 신규 `ConnectedMetronomeScreen.tsx` — 네비게이터에서 application 배선을 분리. `MetronomeScreen`은 순수 뷰로 유지
  - `RootNavigator.tsx` — `MetronomeTab`이 연결된 화면 사용
  - `App.tsx` — `AppContainerProvider`를 `ThemeProvider` 바깥에 마운트
  - `MetronomeScreen.tsx` — `beatCount={4}` / `accentIndices={[0]}` 하드코딩 제거 (**UI-002 해소**), `accessibilityLabel`에 박자표 포함
  - `MetronomeScreen.tsx` — `NumberStepper` 범위 `20~300` → **`30~300`**. 오디오 계약이 30 미만을 거부하므로 기존 UI는 무효 BPM을 입력받을 수 있었다 (**신규 발견 버그**)

  **계약 확장 (추가만)**

  - `MetronomeViewModel`에 `beatCount: number`, `accentIndices: readonly number[]` 추가. 기존 필드·메서드는 그대로이며 preview 팩토리에 기본값을 채웠다

- **[동작 보존 근거]** 메트로놈 탭 외 9개 화면은 preview mock 경로 그대로다. 메트로놈 탭은 기존에 **모든 조작이 no-op**이었으므로 보존할 동작이 없었고, 변경은 전부 기능 획득 방향이다. `MetronomeScreen`은 `viewModel` prop을 받는 구조를 유지해 기존 UI 테스트가 그대로 통과한다. `AppContainerProvider`를 `ThemeProvider` 바깥에 둔 것은 테마가 컨테이너에 의존하지 않기 때문이며 렌더 결과에 영향이 없다.

- **[추가 테스트]** +13건

  | 파일                                                    | 건수 | 내용                                                                                                                                                                                                                                                                                                                  |
  | ------------------------------------------------------- | ---: | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
  | `app/appContainer.test.ts` (신규, vitest)               |    5 | 모드 해석이 `"mock"`에만 반응하고 미설정·오타·`"Mock"`은 native로 폴백, native + 바인딩 없음 → **unavailable(mock 대체 아님)**, mock 모드는 `isMock: true`로 정직하게 표시, 초기 재생 상태가 재생 중이라고 주장하지 않음                                                                                              |
  | `features/metronome/metronome.ui.test.tsx` (신규, jest) |    8 | 도메인 파생 박자, prepare 후에만 시작 가능, pause/resume이 재시작이 아님, **템포 변경이 `updateBpm` 1회이고 `start`는 여전히 1회**, 계약 하한에서 클램프, **언마운트 후 엔진 정지 + 리스너 제거로 늦은 콜백이 도달하지 않음**, 네이티브 부재 시 재생 중이라고 주장하지 않음, 화면이 재생 버튼 대신 "다시 시도"만 노출 |

  기존 `navigation.ui.test.tsx`는 `AppContainerProvider`(mock 컨테이너)로 감싸도록 갱신했다 — 실제 배선 경로를 통과하게 되어 검증 강도가 올라갔다.

- **[검증 결과]** lint 0, typecheck 통과, vitest **76 → 81**, jest **13 → 21**, `expo export` ios/android 성공.

- **[한계 — 정직한 기록]**
  - **소리는 나지 않는다.** 네이티브 구현체가 없으므로 native 모드에서는 `unavailable`, mock 모드에서는 무음이다. 이 슬라이스가 증명한 것은 "오디오가 동작한다"가 아니라 **"배선이 성립하고 부재가 정직하게 표면화된다"**이다.
  - `MockNativeMetronome`은 스스로 beat를 발행하지 않으므로 mock 모드에서 `BeatIndicator`는 움직이지 않는다. 화면에 안내 문구로 명시했다.
  - 실기기·시뮬레이터 실행은 하지 않았다. 검증은 정적 게이트와 테스트 범위까지다.
  - `SettingsStore`는 여전히 휘발성(`InMemorySettingsStore`)이다. `react-native-mmkv` 미설치로 BPM은 앱 재시작 시 기본값 80으로 돌아간다 (SEC-002 유지).

---

## 수정 전후 대비

| 게이트                        | 기준선                 | 1차 후 (RF-001~010) | 2차 후 (RF-011) |
| ----------------------------- | ---------------------- | ------------------- | --------------- |
| `npm run lint`                | 23 errors / 6 warnings | 0 / 0               | **0 / 0**       |
| `npm run typecheck`           | 통과                   | 통과                | **통과**        |
| `npm test` (vitest)           | 50 통과                | 76 통과             | **81 통과**     |
| `npm run test:ui` (jest)      | 8 통과 / **5 실패**    | 13 통과             | **21 통과**     |
| `npm run build` (ios+android) | 성공                   | 성공                | **성공**        |

## 실행 방법

```bash
# 기본(native) — 네이티브 모듈이 없으면 메트로놈이 unavailable 상태를 표시한다
npm start

# 결정적 mock으로 UI 흐름만 미리보기 (무음, BeatIndicator 정지)
EXPO_PUBLIC_AUDIO_MODE=mock npm start
```

## 수정하지 않은 것 (의도적)

| 항목                         | 이유                                                                              |
| ---------------------------- | --------------------------------------------------------------------------------- |
| ARC-001 배선                 | 아키텍처 작업. `ACR-001`로 Codex 반환                                             |
| AUD-001 네이티브 오디오      | 네이티브 계약·구현. Codex 반환                                                    |
| IMG-001 이미지 파이프라인    | 신규 기능. Codex 반환                                                             |
| SEC-001 권한 선언            | 인프라·플랫폼 설정. Codex 반환                                                    |
| EDT-001 편집기 입력 경로     | ViewModel 계약 확장 필요. `ACR-002`                                               |
| EDT-002 팔레트 tick 값       | 도메인 상수 export가 선행되어야 함. Antigravity + Codex                           |
| PRF-001 타임라인 격자        | 컴포넌트 렌더 전략 전면 변경 = 비주얼 결정. Antigravity                           |
| UX-002 박자표 확장           | ViewModel 표면 변경. Codex                                                        |
| UX-003 저장 CTA              | 제품 플로우 결정. `ACR-003` 공동 확인                                             |
| UX-004 뒤로가기·draft 보호   | 네비게이션 동작 + 카피. Antigravity + Codex                                       |
| A11Y-001 SafeAreaView        | 레이아웃 영향이 큰 비주얼 변경. Antigravity (RN 자체 deprecation 경고로 재확인됨) |
| A11Y-003/004/005             | 색·모션·타이포 결정 = 디자인 소유. Antigravity                                    |
| SEC-002 MmkvSettingsStore    | 인프라 이름·계약. Codex                                                           |
| DOM-001/002/003              | 도메인 모델 변경. `ACR-006`/`ACR-007`                                             |
| UX-006 카피 한국어화         | 카피 소유권. Antigravity                                                          |
| SQLite N+1, 스타일 시트 패턴 | **측정 근거 없음.** 지시된 원칙에 따라 최적화하지 않음                            |
