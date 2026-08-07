# Architecture Change Requests

Claude records architecture changes that should not be applied as an incidental refactor in this file.

## Change request template

### ACR-000: Short title

- Discoverer: Claude / Antigravity / Human
- Problem:
- Evidence and reproduction:
- User impact:
- Proposed change:
- Alternative without architecture change:
- Impact: Domain / Application / Infrastructure / Native / UI / Storage / Test
- Breaking change: Yes / No
- Decision owner: Codex
- Status: Proposed / Accepted / Rejected / Superseded

## Open requests

> 2026-08-06 Claude 통합 검수에서 제기됨. 근거는 `docs/review/REVIEW_REPORT.md`.
> 이 요청들은 Claude가 임의로 적용하지 않았다 — 도메인 모델·네이티브 계약·저장 구조·제품 플로우 변경에 해당하기 때문이다.

### 2026-08-07 상태 요약 (기준 커밋 `9878cee`)

| ID      | 상태        | 근거                                                                                            |
| ------- | ----------- | ----------------------------------------------------------------------------------------------- |
| ACR-001 | Implemented | `apps/mobile/src/app/createAppContainer.ts`, `navigation/RootNavigator.tsx`의 `Connected*` 화면 |
| ACR-002 | Implemented | `features/editor/useRhythmEditorViewModel.ts` (`selectToken`/`moveToken`/`undo`/`redo`/`save`)  |
| ACR-003 | Implemented | `features/editor/RhythmEditorScreen.tsx:143` "저장하고 연습하기" CTA                            |
| ACR-004 | Proposed    | 발행 빈도·드롭 정책 문서 없음                                                                   |
| ACR-005 | Proposed    | `packages/domain`에 센트 변환 함수 없음. 계산이 `features/tuner/useTunerViewModel.ts`에 남음    |
| ACR-006 | Proposed    | `packages/domain/src/validation.ts:79-88` 변경 없음                                             |
| ACR-007 | Proposed    | `packages/domain/src/beats.ts` 변경 없음                                                        |
| ACR-008 | Partial     | 삭제·교체 시 파일 정리와 앱 전용 디렉터리는 구현. 고아 이미지 정리와 `DATA_FLOW.md` 정책 미작성 |
| ACR-009 | Proposed    | `eslint.config.mjs`에 제한 규칙 없음                                                            |

검증: lint 0 / typecheck 통과 / vitest 96 / jest 37 / `expo export` ios+android 성공.

### ACR-001: 애플리케이션 배선을 위한 composition root 도입

- Discoverer: Claude
- Problem: 10개 화면 전부가 `create*PreviewViewModel()` mock에 연결되어 있어 Application 층 전체(store 6종, repository, audio adapter, image gateway)가 프로덕션 경로에서 참조되지 않는다.
- Evidence and reproduction: `apps/mobile/src/navigation/RootNavigator.tsx:36-121`. 비테스트 참조 0건 목록은 `docs/review/BASELINE.md` §4.
- User impact: 핵심 과업 8개 중 7개 불가. BPM 조절·박자 선택·음표 추가·재생·저장·삭제가 전부 무동작.
- Proposed change: composition root를 도입해 실제 어댑터로부터 ViewModel을 구성한다. `create*PreviewViewModel`은 테스트·Storybook 전용으로 격리한다. `ARCHITECTURE.md` "Runtime Composition" 규칙(네이티브 부재 시 unavailable 상태 노출, 조용한 mock 폴백 금지)을 그대로 적용한다.
- Alternative without architecture change: 없음. 배선은 아키텍처 작업이다.
- Impact: Application / UI / Test
- Breaking change: No (신규 연결)
- Decision owner: Codex
- Status: Implemented (2026-08-07, `9878cee`) — `createAppContainer.ts`/`createDeviceAppContainer.ts`가 composition root이며 10개 화면 전부 `Connected*` 래퍼로 실제 store·adapter에 연결됨. `create*PreviewViewModel`은 테스트·preview 전용으로 남음

### ACR-002: RhythmEditorViewModel 계약 확장 (탭·드래그 입력 경로)

- Discoverer: Claude
- Problem: `RhythmEditorViewModel`의 표면이 `addQuarterNote` / `fillRemainingWithRest` / `preview` 세 개뿐이다. 도메인의 `insertRhythmEvent` / `moveRhythmEvent` / `resizeRhythmEvent`를 호출할 경로가 없고, 선택·삭제·실행 취소도 없다.
- Evidence and reproduction: `apps/mobile/src/features/editor/viewModel.ts:3-15`. `RhythmEditorScreen.tsx:74-76`에서 타임라인 콜백 3개가 모두 `() => {}`.
- User impact: PRD MVP Outcomes "Tap input is always available alongside drag and drop"와 UI_CONTRACTS "Drag and drop always has a tap-based alternative" 위반. 실제로는 드래그도 탭도 없다.
- Proposed change: ViewModel에 `selectToken(id)`, `insertAt(startTick, type, durationTicks)`, `moveToken(id, startTick)`, `deleteToken(id)`, `undo()`, `redo()`를 추가한다. undo/redo를 위해 `createRhythmEditorStore`에 편집 히스토리 스택이 필요하다.
- Alternative without architecture change: 없음. 현재 계약으로는 4분음표 추가 외 어떤 편집도 표현할 수 없다.
- Impact: Application / UI / Test
- Breaking change: No (추가)
- Decision owner: Codex
- Status: Implemented (2026-08-07, `9878cee`) — `useRhythmEditorViewModel.ts`가 `selectToken`/`insertAt`/`moveToken`/`deleteToken`/`undo`/`redo`/`save`를 제공하고 `createRhythmEditorStore`에 히스토리 스택이 추가됨

### ACR-003: 저장(save) 액션의 배치 결정

- Discoverer: Claude
- Problem: 저장 CTA가 어느 화면에도 없다. `MeasureCardRepository.save`와 `createRhythmEditorStore.markSaved`의 호출 지점이 존재하지 않는다.
- Evidence and reproduction: `RhythmEditorScreen.tsx` 최종 CTA는 "들어보기", `PracticePlayerScreen.tsx`는 재생/일시정지만 제공.
- User impact: 핵심 과업 7번(저장)·8번(다시 실행) 불가. PRD Primary Flow 6단계가 UI에 없다. 사용자는 앱을 닫는 순간 작업을 잃는다.
- Proposed change: 저장 액션을 편집기에 둘지 플레이어에 둘지, 자동 저장을 도입할지 결정한다. `STATE_MODEL.md` "Editor Invariant"는 "explicit save action"을 요구하므로 자동 저장은 해당 문서 개정을 수반한다.
- Alternative without architecture change: 없음. 제품 플로우 결정이다.
- Impact: UI / Application / Storage
- Breaking change: No
- Decision owner: Codex (+ Antigravity, 제품 플로우이므로 공동 확인)
- Status: Implemented (2026-08-07, `9878cee`) — 명시적 저장을 편집기에 배치했다. 자동 저장은 도입하지 않았으므로 `STATE_MODEL.md`의 "explicit save action" 불변식이 유지된다. 이탈 시 `usePreventRemove(isDirty)`로 draft를 보호한다 (`ConnectedRhythmEditorScreen.tsx:33-35`)

### ACR-004: BeatEvent 발행 빈도·드롭 정책 명문화

- Discoverer: Claude
- Problem: `BeatEvent`가 subdivision마다 JS 브릿지로 전달되는 계약이나, throttle·coalescing·drop 정책이 어디에도 정의되어 있지 않다. 300 BPM · subdivision 4 · 4/4에서 초당 20 이벤트다.
- Evidence and reproduction: `packages/audio-contracts/src/types.ts:22-29`, `apps/mobile/src/native/specs/NativeMetronome.ts:39`.
- User impact: 배선 후 고 BPM에서 UI 지터 가능. 오디오는 네이티브 소유라 영향 없음.
- Proposed change: 계약에 "네이티브는 프레임을 드롭할 수 있다"는 명시적 허용과 최대 발행 빈도(예: 30Hz 상한)를 문서화한다. JS는 `sequence`로 유실을 감지하되 보정하지 않는다.
- Alternative without architecture change: JS 측에서만 throttle. 브릿지 부하는 남으므로 열등하다.
- Impact: Native / Application
- Breaking change: No (정책 명문화)
- Decision owner: Codex
- Status: Proposed

### ACR-005: 센트·음 이름 변환을 도메인 순수 함수로 이동

- Discoverer: Claude
- Problem: 센트 계산, 음 이름 변환, A4 기준 주파수 적용이 전부 네이티브 내부에 있어 JS 테스트가 불가능하다. 지시된 P0 테스트 항목 "튜너 센트 계산"을 작성할 대상이 없다.
- Evidence and reproduction: `packages/audio-contracts/src/types.ts:44-51` — `PitchSample`이 `noteName`과 `cents`를 이미 계산된 값으로 받는다. 코드베이스 전체에 변환 로직 0건.
- User impact: 간접적. 튜너 정확도를 회귀 테스트로 보호할 수 없다.
- Proposed change: 네이티브는 `frequencyHz` / `confidence` / `inputLevel`만 발행하고, `noteName`·`cents` 변환을 `packages/domain`의 순수 함수(`frequencyToNote(hz, referenceA4Hz)`)로 옮긴다. A4 기준 변경도 JS에서 즉시 반영되어 네이티브 왕복이 줄어든다.
- Alternative without architecture change: 네이티브에 남기고 플랫폼 단위 테스트로 검증. 유효하나 두 플랫폼에 로직이 중복된다.
- Impact: Domain / Native / Test
- Breaking change: Yes (`PitchSample` 필드 축소)
- Decision owner: Codex
- Status: Proposed

### ACR-006: overlap 상태에서 remainingTicks의 의미 정리

- Discoverer: Claude
- Problem: `validateMeasure`가 `occupiedTicks`를 duration 단순 합으로 계산해, 이벤트가 겹칠 때 실제 점유 구간보다 큰 값이 되고 `remainingTicks`가 0으로 clamp된다. `status: "overlap"`과 `remainingTicks: 0`이 동시에 보고되어 상호 모순된다.
- Evidence and reproduction: `packages/domain/src/validation.ts:76-84`. `RhythmEditorScreen.tsx:59`가 `capacityTicks - remainingTicks`를 진행률로 표시하므로 사용자에게 틀린 수치가 노출된다.
- User impact: 겹침 상태에서 "남은 박자" 안내가 틀린다.
- Proposed change: 구간 합집합 기반 계산으로 바꾸거나, `overlap`/`invalid` 상태에서 `remainingTicks`를 `null`로 만들어 "계산 불가"를 타입으로 표현한다.
- Alternative without architecture change: UI가 `status !== "overlap"`일 때만 진행률을 표시. 증상은 가려지나 도메인 반환값의 모순은 남는다.
- Impact: Domain / UI / Test
- Breaking change: Yes (`MeasureValidation.remainingTicks` 타입 변경 시)
- Decision owner: Codex
- Status: Proposed

### ACR-007: 6/8 복합 박자 그룹핑 모델

- Discoverer: Claude
- Problem: `calculateBeatPositions`가 6/8을 numerator=6 → 6박으로 취급하고 첫 박에만 강세를 준다. 음악적으로 6/8은 점4분음표 2박(강-약-약, 중강-약-약)이다.
- Evidence and reproduction: `packages/domain/src/beats.ts:4-14`. `TimeSignature`에 박 그룹핑 개념이 없다.
- User impact: 6/8 연습 시 박자 표시와 악센트가 관례와 다르다. 6/8을 명시 지원한다고 선언한 제품에서 체감된다.
- Proposed change: `TimeSignature`에 `beatGrouping: readonly number[]`(6/8은 `[3, 3]`)를 추가하고 `calculateBeatPositions`가 이를 사용한다. `MetronomeConfig.accents`도 여기서 파생 가능하다.
- Alternative without architecture change: UI가 6/8을 특수 케이스로 처리. 도메인 지식이 UI로 새어나가므로 열등하다.
- Impact: Domain / Native (accents) / Storage (마이그레이션 가능성) / UI / Test
- Breaking change: Yes (저장된 `TimeSignature` 구조 변경 시 마이그레이션 필요)
- Decision owner: Codex
- Status: Proposed

### ACR-008: 이미지 수명주기 정책 정의

- Discoverer: Claude
- Problem: 카드 삭제 시 `cropped_image_uri`가 가리키는 이미지 파일이 삭제되지 않는다. 원본 이미지 보관 정책과 크롭 중간 산출물 정리 정책도 미정의다.
- Evidence and reproduction: `SqliteMeasureCardRepository.remove()`는 `measure_cards` 행만 삭제한다(`rhythm_events`는 CASCADE). 파일 시스템 정리 코드 0건.
- User impact: 사용자가 삭제를 요청해도 악보 사진이 기기에 남는다. PRD Privacy 약속과 어긋난다. 저장 공간도 누적된다.
- Proposed change: (a) 삭제 use case가 DB 행과 이미지 파일을 함께 정리, (b) 크롭 결과는 앱 전용 디렉터리에 저장하고 원본 복사본은 크롭 성공 즉시 삭제, (c) 앱 시작 시 고아 이미지 정리 경로, (d) 정책을 `DATA_FLOW.md`에 문서화.
- Alternative without architecture change: 없음. 이미지 파이프라인 구현과 동시에 설계해야 하며 나중에 붙이기 어렵다.
- Impact: Application / Infrastructure / Storage
- Breaking change: No
- Decision owner: Codex
- Status: Partial (2026-08-07, `9878cee`) — (a)(b) 완료: `createPracticeSession.ts:188-218`이 카드 삭제·이미지 교체 시 파일을 정리하고, `ExpoImageAssetStore`가 앱 전용 디렉터리 밖 URI를 삭제하지 않는다. (c) 앱 시작 시 고아 이미지 정리와 (d) `DATA_FLOW.md` 정책 문서화는 미완

### ACR-009: 오디오 스케줄링용 JS 타이머 금지를 lint로 강제

- Discoverer: Claude
- Problem: 현재 `setInterval`/`setTimeout` 사용은 0건이며 ADR-002와 PRD Acceptance Criteria를 준수한다. 그러나 이를 강제하는 자동 게이트가 없어 배선·구현 과정에서 회귀할 수 있다.
- Evidence and reproduction: 전체 소스에서 두 API 호출 0건 확인.
- User impact: 회귀 시 오디오 타이밍이 JS 이벤트 루프 지터에 노출된다. 이는 제품의 핵심 품질 주장을 무너뜨린다.
- Proposed change: `eslint.config.mjs`에 `no-restricted-globals` 또는 `no-restricted-syntax`로 오디오 관련 경로(`src/application/playback`, `src/application/tuner`, `src/native`)에서 `setInterval`/`setTimeout` 사용을 오류로 지정한다.
- Alternative without architecture change: 코드 리뷰로 방지. 사람에 의존하므로 열등하다.
- Impact: Test / 도구
- Breaking change: No
- Decision owner: Codex
- Status: Proposed
