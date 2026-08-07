# Performance Audit

## 검증 방법과 한계 (먼저 명시)

**런타임 프로파일링은 수행하지 않았다.** 이유:

1. 실기기·시뮬레이터 실행 환경이 이 리뷰 세션에 없다.
2. 화면이 실제 데이터에 배선되어 있지 않아(ARC-001), 프로파일링해도 no-op ViewModel의 정적 렌더만 측정된다.
3. 네이티브 오디오가 없어(AUD-001) 재생 중 부하를 재현할 수 없다.

따라서 아래 항목은 **정량 근거가 있는 것**과 **코드 수준 추정**을 명확히 구분해 기록한다. 지시된 원칙("성능 최적화는 측정 근거가 있는 항목부터")에 따라, 추정 항목은 수정하지 않고 보고만 했다.

---

## 1. 정량 근거가 있는 항목

### PRF-001 — RhythmTimeline이 마디당 최대 960개 터치 뷰를 생성 (P0)

`apps/mobile/src/components/RhythmTimeline.tsx:20, 34-51`

```tsx
const TICK_WIDTH = 30;
contentContainerStyle={{ width: capacityTicks * TICK_WIDTH, ... }}
{Array.from({ length: capacityTicks }).map((_, i) => (
  <TouchableOpacity key={`tick-${i}`} style={[...]} onPress={() => onSelectEmptyTick(i)} />
))}
```

`capacityTicks`는 도메인이 계산한 tick 수다 (ADR-004: `numerator × 960 / denominator`).

| 박자표  | capacityTicks | 생성 뷰 수 |     콘텐츠 폭 |
| ------- | ------------: | ---------: | ------------: |
| 2/4     |           480 |        480 |     14,400 px |
| 3/4     |           720 |        720 |     21,600 px |
| **4/4** |       **960** |    **960** | **28,800 px** |
| 6/8     |           720 |        720 |     21,600 px |

**계산은 소스에서 직접 도출된 것이며 추정이 아니다.**

각 `TouchableOpacity`는 네이티브 뷰 + 터치 리스폰더 + `Animated` 불투명도 상태를 갖는다. 960개는 RN 기준 명백한 과부하이며, 가상화(`FlatList`) 없이 전량 마운트된다.

부수 효과: 4분음표 1개(240 ticks)의 폭이 7,200px로, 일반적인 기기 화면 폭(~390pt)의 약 18배다. 마디를 조망할 수 없다.

**근본 원인**: tick(음악적 해상도 단위)을 픽셀 격자로 오해했다.

**권장**: 격자를 표시 해상도 단위(예: 16분음표 = 60 ticks, 4/4 기준 16칸)로 렌더링하고, 위치는 `containerWidth × (startTick / capacityTicks)` 비율로 계산한다. 배경 격자는 단일 `Pressable` + `locationX → tick` 변환으로 대체하면 뷰 수가 960 → 16으로 줄어든다.

**주체**: Antigravity

### PRF-002 — TunerGauge 렌더 중 ref 접근 (P1)

`apps/mobile/src/components/TunerGauge.tsx:18`

eslint `react-hooks/refs`가 오류로 검출했다 — 도구가 확인한 정량 근거다.

```tsx
const animatedCents = useRef(new Animated.Value(cents)).current;
const translateX = animatedCents.interpolate({ ... });  // 렌더 본문
```

매 렌더마다 새 `AnimatedInterpolation` 노드가 생성된다. 튜너는 배선 후 초당 수십 회 갱신되는 화면이므로 누적된다. → **Claude 수정 완료 (RF-004)**

### PRF-003 — 불안정한 props가 memo를 무효화 (P1)

측정 가능한 사실: 다음 props가 매 렌더마다 새 참조로 생성된다.

| 위치                                                                              | 불안정 props                                                           |
| --------------------------------------------------------------------------------- | ---------------------------------------------------------------------- |
| `MetronomeScreen.tsx:50`                                                          | `accentIndices={[0]}` (새 배열)                                        |
| `PracticePlayerScreen.tsx:54`                                                     | `accentIndices={[0]}` (새 배열)                                        |
| `RhythmEditorScreen.tsx:74-76`                                                    | `onSelectToken/onMoveToken/onSelectEmptyTick={() => {}}` (새 함수 3개) |
| `RhythmEditorScreen.tsx:82`                                                       | `RhythmPalette onSelect={(type, duration) => {...}}` (새 함수)         |
| `MetronomeScreen.tsx:70`, `SettingsScreen.tsx:47,64`, `MeasureSetupScreen.tsx:56` | `NumberStepper onChange={...}` (새 함수)                               |
| `RhythmTimeline.tsx:11`                                                           | `RhythmPalette options` 배열이 컴포넌트 본문에서 매 렌더 재생성        |

`React.memo`를 적용하더라도 이 참조들 때문에 무효화된다. → **Claude 부분 수정 (RF-008): memo 적용 + 모듈 상수화 가능한 부분 안정화. 부모 콜백 안정화는 배선 시점에 Codex/Antigravity 처리**

## 2. 코드 수준 추정 (측정 근거 없음 — 수정하지 않음)

### 재생 중 전체 Screen 리렌더링

현재 `MetronomeScreen`·`PracticePlayerScreen`은 `model.currentBeatIndex`가 바뀌면 화면 전체가 리렌더된다. 배선 후 beat 이벤트마다 `TopAppBar`, `TempoDisplay`, `NumberStepper`, `PrimaryCTA`가 모두 재조정된다.

**추정 근거**: ViewModel 객체 전체가 하나의 prop이므로 어떤 필드가 바뀌어도 화면 전체가 리렌더된다. Zustand selector 범위를 좁힐 수 있는 지점이지만, **배선 전이라 실제 갱신 빈도를 알 수 없다.**

**권장(배선 시)**: `currentBeatIndex`만 별도 selector로 구독하고 `BeatIndicator`를 그 subscription 안에 격리한다. `DATA_FLOW.md`가 이미 "Beat visualization — 절대 전역 상태로 두지 않는다"고 명시했다.

### Zustand selector 범위

현재 store들은 `createStore`(vanilla)로만 생성되고 React 바인딩(`useStore`)이 없다. selector 범위를 평가할 대상 자체가 없다. **배선 시 검토 항목으로 이월.**

### 불필요한 Context

`ThemeContext` 하나뿐이며 값은 `useMemo`로 안정화되어 있다(`ThemeProvider.tsx:13-15`). 문제 없다. 단, 현재 Provider가 마운트되지 않아 항상 기본값이 반환된다(UI-001, 수정 완료).

### Reanimated / JS-thread animation 혼용

`react-native-reanimated@4.5.1`이 설치되어 있으나 **소스에서 import 0건**이다. 모든 애니메이션은 `Animated`(RN 기본) API를 사용한다. 혼용은 없다.

`useNativeDriver` 사용 현황:

| 컴포넌트                         | 드라이버 | 판정                                                             |
| -------------------------------- | -------- | ---------------------------------------------------------------- |
| `BeatIndicator` (scale, opacity) | `true`   | **적정** — transform/opacity는 네이티브 지원                     |
| `TunerGauge` (translateX)        | `true`   | **적정**                                                         |
| `MeasureProgress` (width %)      | `false`  | **불가피** — 레이아웃 속성. `scaleX` 기반으로 바꾸면 `true` 가능 |
| `PitchConfidence` (width %)      | `false`  | **불가피** — 위와 동일                                           |

`MeasureProgress`·`PitchConfidence`를 `scaleX` + `transformOrigin` 방식으로 바꾸면 JS 스레드 부하를 없앨 수 있으나, 저빈도 갱신 컴포넌트이므로 **측정 근거 없이 수정하지 않는다.**

### 대형 이미지 메모리 / 썸네일 / 이미지 캐시

이미지 파이프라인이 존재하지 않는다(IMG-001). `Image` 컴포넌트 사용 0건이며, 모든 이미지 영역이 빈 `View` placeholder다. **평가 대상 없음.** 구현 시 다음이 필수 검토 항목이다:

- 원본 해상도 그대로 `Image`에 전달 금지 (`resizeMethod`, 다운샘플링)
- 라이브러리 목록용 썸네일 별도 생성
- 캐시 정책과 삭제 시 정리 (SEC-003)

### 드래그 성능

드래그 구현이 없다(EDT-001). **평가 대상 없음.** 구현 시 `react-native-gesture-handler` + Reanimated worklet으로 JS 스레드를 우회할 것을 권장한다(두 패키지 모두 이미 설치되어 있다).

### 앱 시작 시간

Android Hermes 번들 3.5MB. `@expo/vector-icons`가 **전체 아이콘 폰트 세트를 번들에 포함**한다 — FontAwesome6_Solid 424KB, MaterialCommunityIcons 1.3MB, Ionicons 390KB 등 총 약 4MB의 폰트 에셋. 실제로 사용하는 것은 `Feather` 하나뿐이다.

**근거**: `expo export` 로그의 에셋 목록(`docs/review/BASELINE.md` 빌드 절 참조).

**권장**: `Feather`만 선택적으로 import하거나 필요한 아이콘을 SVG로 인라인한다. 다만 이는 번들 크기 문제이며 **시작 시간 영향은 측정하지 않았다.** → Antigravity 검토 항목

### SQLite 쿼리

`SqliteMeasureCardRepository`의 `list()`가 N+1 패턴이다 — 카드 목록 1회 조회 후 카드마다 `SELECT_EVENTS`를 1회씩 실행한다(`mapRowWithEvents`).

```ts
const rows = await this.database.getAllAsync<CardRow>(...);
return await Promise.all(rows.map((row) => this.mapRowWithEvents(row)));
```

**추정**: 카드 수가 수십 개 규모인 개인용 로컬 앱에서는 실질 영향이 낮다. `rhythm_events_card_position` 인덱스도 존재한다. **측정 근거가 없으므로 수정하지 않는다.** 카드 수가 수백을 넘으면 단일 JOIN 쿼리 + 그룹핑으로 전환할 것을 권장한다.

### 긴 연습 세션 메모리 증가 / listener 누수

**listener 해제 감사 결과**: `addBeatListener` / `addPitchListener`의 **호출자가 프로덕션 코드에 0건**이다. 따라서 현재 누수는 존재하지 않는다.

계약 자체는 안전하게 설계되어 있다 — `MockNativeMetronome.addBeatListener`(`MockNativeMetronome.ts:87-98`)와 `MockNativeTuner.addPitchListener`가 모두 idempotent한 `remove()`를 반환한다(`isRemoved` 가드).

**배선 시 필수 요구사항**: 모든 구독을 `useEffect` cleanup에서 해제할 것. 화면 언마운트 시 `stop()` 호출도 함께. 이는 배선 PR의 리뷰 체크리스트 항목이 되어야 한다.

## 3. 수정 항목 요약

| ID               | 조치                            | 근거 유형                         |
| ---------------- | ------------------------------- | --------------------------------- |
| PRF-001          | 보고 (Antigravity)              | 정량 — 소스 직접 계산             |
| PRF-002          | **Claude 수정**                 | 정량 — eslint 검출                |
| PRF-003          | **Claude 부분 수정**            | 정량 — 소스 직접 확인             |
| PRF-004          | **Claude 수정** (의존성 누락만) | 정량 — 소스 직접 확인             |
| 재생 중 리렌더   | 보고, 배선 시 검토              | 추정                              |
| SQLite N+1       | 보고, 수정 안 함                | 추정                              |
| 아이콘 폰트 번들 | 보고 (Antigravity)              | 정량(에셋 크기) / 추정(시작 시간) |
| 이미지·드래그    | 평가 불가                       | 구현 부재                         |
