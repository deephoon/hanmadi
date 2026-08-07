# UX / Accessibility Audit

분류: `Critical` (핵심 과업 불가) / `Major` (과업 완수 저해) / `Minor` (완성도)

## 1. 핵심 사용자 과업 통과 여부

| #   | 과업           | 상태     | 근거                                                                              |
| --- | -------------- | -------- | --------------------------------------------------------------------------------- |
| 1   | 앱 실행        | **통과** | 홈 화면 진입, 하단 3탭 이동 동작                                                  |
| 2   | 한 마디 촬영   | **불가** | 카메라 구현·권한 선언 부재 (IMG-001, SEC-001)                                     |
| 3   | 크롭           | **불가** | 크롭 영역이 `(VisionKit Crop Area Placeholder)` 문자열                            |
| 4   | BPM·박자 설정  | **불가** | 스테퍼·세그먼트가 no-op ViewModel에 연결 (ARC-001). 2/4·3/4 선택지 없음 (UX-002)  |
| 5   | 음표·쉼표 입력 | **불가** | 팔레트 tick 단위 불일치로 무반응 (EDT-002), 탭·드래그 콜백 전부 빈 함수 (EDT-001) |
| 6   | 반복 재생      | **불가** | 네이티브 오디오 부재 (AUD-001)                                                    |
| 7   | 저장           | **불가** | 저장 CTA가 어느 화면에도 없음 (UX-003)                                            |
| 8   | 다시 실행      | **불가** | 저장되지 않으므로 불러올 대상 없음                                                |

**8개 과업 중 1개만 통과한다.**

## 2. Critical

### C-1. 음표 입력 무반응 (EDT-002)

리듬 팔레트의 모든 버튼이 시각적으로 눌리지만 아무 일도 일어나지 않는다. 오류 메시지도 없다. 사용자는 앱이 고장났다고 판단한다. **무반응은 오류 메시지보다 나쁘다** — 사용자가 자기 조작을 의심하며 같은 동작을 반복한다.

### C-2. 편집기 사용 불가 (PRF-001)

4/4 마디 타임라인의 콘텐츠 폭이 28,800px다. 4분음표 하나가 화면 폭의 약 18배를 차지한다. 마디 전체를 조망할 수 없어 "한 마디를 편집한다"는 제품 개념 자체가 화면에서 성립하지 않는다.

### C-3. 저장 경로 부재 (UX-003)

"연습 → 저장 → 다시 연습"이 제품의 반복 루프인데 저장 진입점이 없다. 홈과 라이브러리는 저장된 카드를 보여줄 준비가 되어 있으나 채울 방법이 없다.

### C-4. 드래그 대체 경로 부재 (EDT-001)

PRD MVP Outcomes와 UI_CONTRACTS가 모두 "드래그에는 항상 탭 대안이 있다"를 요구한다. 현재는 **드래그도 탭도 없다.** 요구사항 위반 이전에 기능 자체의 부재다.

## 3. Major

### M-1. 뒤로 가기 시 데이터 손실 (UX-004)

편집 중 화면을 벗어나면 draft가 사라진다. 확인 다이얼로그 없음, 실행 취소 없음, 자동 저장 없음. `createRhythmEditorStore.isDirty`가 준비되어 있으나 구독되지 않는다.

### M-2. Android Safe Area 미대응 (A11Y-001)

`react-native`의 `SafeAreaView`는 iOS 전용이다. Android 노치 기기에서 앱바가 상태바에 가리고, 제스처 내비게이션에서 하단 탭이 홈 인디케이터와 겹친다. `react-native-safe-area-context`가 설치되어 있고 `SafeAreaProvider`도 마운트되어 있는데 `useSafeAreaInsets()`는 한 번도 호출되지 않는다.

React Native 자체가 이를 경고한다. UI 테스트 실행 중 `TopAppBar.tsx:49`와 `BottomNavigation.tsx:37`에서 다음이 출력된다:

```
SafeAreaView has been deprecated and will be removed in a future release.
Please use 'react-native-safe-area-context' instead.
```

즉 접근성 문제일 뿐 아니라 향후 RN 업그레이드 시 깨질 코드다.

### M-3. 라이브러리 카드 스크린리더 접근 불가 (UX-005)

`onTouchEnd`로 구현된 카드는 접근성 트리에서 활성화 가능한 요소로 노출되지 않는다. VoiceOver·TalkBack 사용자는 저장된 마디를 열 수 없다.

### M-4. NumberStepper 조작 안내 불일치 (A11Y-002)

`accessibilityRole="adjustable"`을 선언했으나 `accessibilityActions`가 없다. 스크린리더가 "조절 가능"이라 안내한 뒤 스와이프해도 값이 바뀌지 않는다. BPM은 이 앱에서 가장 자주 조작하는 값이다.

### M-5. 박자표 커버리지 부족 (UX-002)

4/4·6/8만 선택 가능. 2/4(행진곡)·3/4(왈츠)를 연습할 수 없다.

### M-6. 시각 박자 안내가 실제 박자와 불일치 (UI-002, UI-003)

`BeatIndicator`가 항상 점 4개를 그린다. 3/4를 선택해도 4개다. 타임라인 박 구분선도 `ticksPerBeat=240` 고정이라 6/8에서 어긋난다. **소리 없이도 상태를 이해해야 한다**는 요구를 정면으로 저해한다.

### M-7. 튜너 신뢰도가 실제 신뢰도가 아님

`TunerScreen.tsx:22-25`가 status로부터 `1 / 0.5 / 0`을 역산한다. `PitchSample.confidence`의 연속값이 버려진다. 사용자는 3단계 막대만 본다.

## 4. Minor

### m-1. 개발 문자열 노출 (UX-006)

- `(VisionKit Crop Area Placeholder)` — 크롭 화면 중앙
- `(VisionKit Crop Image Placeholder: mock://cropped-measure)` — 편집기 상단
- `"Native mock preview"` — 플레이어 상태 배너 기본값
- `"4/4 · 720/960 ticks"` — "tick"은 내부 단위

미구현 상태를 알리는 것 자체는 정직하나(권장), 문구가 개발자용이다. 사용자에게는 "이 기능은 아직 준비 중입니다" 수준의 안내가 필요하다.

### m-2. 영어 접근성 라벨 (UX-006)

`"Back"`, `"Close"`, `"Retry"`, `"Rotate"`, `"Confirm"`, `"Confidence"`. 한국어 스크린리더 사용자가 영어를 듣는다.

### m-3. 상태 배너 문구 중복 (UX-007)

`RhythmEditorScreen`이 `title`과 `message`에 같은 문자열을 전달해 같은 문장이 두 번 표시·낭독된다.

### m-4. 색만으로 구분되는 신뢰도 막대 (A11Y-003)

`PitchConfidence`는 색상만으로 상태를 구분한다. `status.warning` `#F59E0B`의 대비는 약 2.0:1로 비텍스트 기준 3:1에도 미달한다. 색각 이상 사용자와 밝은 실외에서 구분 불가.

### m-5. 모션 줄이기 미대응 (A11Y-004)

박자마다 스케일 1.0 → 1.2 애니메이션이 최대 초당 5회 반복된다. `AccessibilityInfo.isReduceMotionEnabled()` 구독 없음. 토큰은 준비되어 있다.

### m-6. Dynamic Type 위험 지점 (A11Y-005)

`TopAppBar` `minHeight: 56` + `numberOfLines={1}`, 타임라인 `height: 120`, 이미지 프리뷰 `height: 100`. 글자 최대 확대 시 잘림 발생 가능. 실기기 검증 필요.

### m-7. 한 손 조작

주요 CTA가 화면 하단에 배치되어 있어 엄지 도달 범위 측면에서는 양호하다. 다만 `TopAppBar`의 뒤로 가기가 좌상단 단독이며(현재는 렌더링되지도 않음), 편집기의 팔레트가 스크롤 콘텐츠 안에 있어 화면을 내려야 도달한다.

## 5. 긍정 평가

- **화면당 주요 CTA가 1개**로 잘 통제되어 있다. `PrimaryCTA`가 화면 하단에 단독 배치되고 보조 액션은 `intent="secondary"`/`"quiet"`로 시각적 위계가 명확하다. PRD "One screen asks for one primary decision"에 부합한다.
- **첫 CTA 발견 가능성이 높다.** 홈 화면 상단에 "어려운 한 마디만 찍어보세요" 헤드라인과 "악보 한 마디 찍기" CTA가 즉시 보인다.
- **터치 타겟이 일관되게 관리된다.** `touchTarget.minimum` 토큰이 `AppButton`, `IconButton`, `SegmentedControl`, `ChoiceChip`, `RhythmToken`, `BottomNavigation`에 모두 적용되어 있다.
- **권한 거부 복구 경로가 구현되어 있다.** `PermissionState` 컴포넌트가 `denied`/`blocked`를 구분하고 "설정 열기" 액션을 제공한다. PRD "Permission denial never traps the user in a request loop"에 부합한다.
- **빈 상태·오류 상태가 갖춰져 있다.** `EmptyState`, `ErrorState`, `LoadingState`, `StatusBanner`가 모두 구현되어 있고 홈·라이브러리에서 사용된다.
- **상태 배너가 색에만 의존하지 않는다.** `StatusBanner`가 status별 아이콘(`check-circle`/`alert-triangle`/`x-circle`/`info`)을 함께 렌더링한다.
- **버튼 로딩 상태가 중복 제출을 막는다.** `AppButton`이 `isLoading` 시 `disabled`를 적용하고 `accessibilityState={{ busy }}`를 노출한다.
- **재생 중 레이아웃이 안정적이다.** `BeatIndicator`가 `transform: scale`과 `opacity`만 애니메이션하므로 레이아웃을 밀지 않는다.

## 6. 판정

핵심 과업 8개 중 7개가 성립하지 않는다. 이는 UI 품질 문제가 아니라 **배선·네이티브 구현 부재**의 결과다(ARC-001, AUD-001, IMG-001). Antigravity의 UI 산출물 자체는 컴포넌트 계약을 충실히 따랐고, 접근성 기본기(터치 타겟, role/state, 상태 컴포넌트)도 갖춰져 있다.

UI 층에 귀속되는 실제 결함은 **EDT-002(tick 단위), PRF-001(타임라인 격자), A11Y-001(Safe Area), UX-005(onTouchEnd), A11Y-002~005**이며, 이 중 EDT-002와 PRF-001이 가장 시급하다.
