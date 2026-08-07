# Test Gap Report

기준선: vitest 50 tests / 7 files 통과, jest UI 13 tests 중 5 실패 (`BASELINE.md`)

## 1. 현재 커버리지 지도

| 영역               | 파일                                 | 케이스 수 | 평가                                                                                            |
| ------------------ | ------------------------------------ | --------: | ----------------------------------------------------------------------------------------------- |
| 도메인 — 마디 용량 | `packages/domain/src/domain.test.ts` |         4 | 4/4, 6/8, 잘못된 denominator, numerator 0                                                       |
| 도메인 — 검증      | 〃                                   |         5 | 정확히 채움, 초과, 미완성, 음표+쉼표 혼합, 겹침                                                 |
| 도메인 — 편집      | 〃                                   |         5 | 자동 쉼표, 충돌 이동 거부, 불변 삽입, 용량 초과 리사이즈 거부, 정규화                           |
| 도메인 — 박 표현   | 〃                                   |         2 | 4/4 박 위치, 숫자 카운트 라벨                                                                   |
| 애플리케이션 상태  | `applicationState.test.ts`           |         6 | 플로우 데이터 보존, draft 분리, 오디오 실패, 권한 거부, 튜너 무입력, 라우트/인터럽트 분리       |
| 저장소             | `storage.test.ts`                    |         6 | 인메모리 왕복, 스키마, 트랜잭션, 행 매핑, repeatCount 범위                                      |
| 네이티브 계약      | `audioContracts.test.ts`             |         8 | prepare 강제, 전이, BPM 갱신, 백그라운드 suspend, 인터럽트 복구, 리스너 idempotent 해제, 무입력 |
| 네이티브 어댑터    | `nativeAdapters.test.ts`             |         4 | mock 명시성, 조용한 폴백 금지, BPM 검증, 텔레메트리 전달·해제                                   |
| 이미지 게이트웨이  | `imageGateway.test.ts`               |         2 | 안정적 결과, 타입 오류                                                                          |
| UI 화면 계약       | `screens.ui.test.tsx`                |         4 | 권한 차단 복구, 쉼표 채우기, 오디오 재시도, 튜너 상태                                           |
| 네비게이션         | `navigation.ui.test.tsx`             |         9 | 탭 전환, 8개 라우트 등록                                                                        |

**기존 커버리지는 지시된 P0 항목 상당수를 이미 충족한다.** 특히 오디오 상태 전이, 권한 거부, 저장·복구, invalid measure, BPM 변경이 잘 덮여 있다.

## 2. P0 갭

### G-P0-1. 2/4 · 3/4 tick 계산 — **보강 완료**

기존 테스트는 4/4(960)와 6/8(720)만 검증했다. 지시된 검수 대상인 2/4(480), 3/4(720)와 각 `ticksPerBeat`가 미검증이었다.

→ `packages/domain/src/domain.test.ts`에 추가 (RF-009)

### G-P0-2. BPM 경계값 — **보강 완료**

`assertValidBpm`은 30–300을 강제하지만, 경계값(30·300 허용, 29·301 거부, `NaN`/`Infinity` 거부) 테스트가 없었다. BPM은 PRD가 명시적으로 범위를 규정한 값이다.

→ `packages/audio-contracts/src/audioContracts.test.ts`에 추가 (RF-009)

### G-P0-3. subdivision·accent 검증 — **보강 완료**

`assertValidMetronomeConfig`의 accent 배열 길이 규칙(`numerator × subdivision`)과 subdivision 양의 정수 규칙이 미검증이었다. 지시된 "subdivision과 accent 계산" 항목에 해당한다.

→ `packages/audio-contracts/src/audioContracts.test.ts`에 추가 (RF-009)

### G-P0-4. 마디 경계 정확성 — **보강 완료**

`[startTick, startTick + durationTicks)` 반개구간 규칙(ADR-004)의 경계 케이스가 미검증이었다: 마디 끝에 정확히 닿는 이벤트는 허용, 1 tick 초과는 거부, 인접 이벤트가 경계를 공유할 때 겹침이 아님.

→ `packages/domain/src/domain.test.ts`에 추가 (RF-009)

### G-P0-5. 튜너 센트 계산 — **구현 부재로 테스트 불가**

지시된 P0 항목이나, **해당 순수 함수가 코드베이스에 존재하지 않는다.**

센트·음 이름·A4 기준 주파수 변환은 전부 네이티브가 수행해 `PitchSample { frequencyHz, noteName, cents, confidence, inputLevel }`로 전달하는 구조다(`packages/audio-contracts/src/types.ts:44-51`). 도메인·애플리케이션·UI 어디에도 변환 로직이 없다.

JS 층에서 검증 가능한 것은 `assertValidReferenceFrequency`(400–480Hz 범위)뿐이며, 이는 보강했다(RF-009).

**없는 API에 대한 테스트를 지어내지 않았다.** 이 항목은 `ACR-005`로 Codex에 반환한다 — 센트 변환을 도메인 순수 함수로 옮기면 테스트 가능해진다.

## 3. P1 갭

### G-P1-1. 드래그와 탭 입력 — **테스트 불가**

입력 경로 자체가 없다(EDT-001). `onSelectToken` / `onMoveToken` / `onSelectEmptyTick`이 모두 빈 함수다. 테스트할 동작이 없다.

**전제 조건**: EDT-001 해소 후 작성. 도메인 `moveRhythmEvent`는 이미 테스트되어 있으므로, 필요한 것은 UI 인터랙션 → ViewModel 액션 → 도메인 호출 경로의 통합 테스트다.

### G-P1-2. 실행 취소 / 다시 실행 — **기능 부재**

undo/redo 스택이 존재하지 않는다. `createRhythmEditorStore`는 `persistedBaseline`과 `draft` 두 스냅샷만 유지하며 `discard()`(전체 되돌리기)만 제공한다.

**전제 조건**: EDT-001의 계약 확장(`ACR-002`)에 undo/redo가 포함되어야 함.

### G-P1-3. 자동 쉼표 채우기 — **커버됨 (갭 아님)**

`domain.test.ts`의 "fills every uncovered interval with deterministic rests"가 이미 검증한다. 추가로 여러 갭이 흩어진 경우와 표준 음가 분할(`STANDARD_REST_TICKS`)의 탐욕적 선택을 보강했다 (RF-009).

### G-P1-4. 인터럽트 복구 — **부분 커버**

mock 수준의 전이(`suspend` → `resume`)는 `audioContracts.test.ts`가 검증한다. 그러나 **실제 인터럽트 복구는 네이티브 동작이며 mock 테스트로 증명되지 않는다**(`ARCHITECTURE.md` "Success Boundary" 참조).

- 커버됨: 백그라운드 suspend, 인터럽트 began/ended, 명시적 resume 요구
- 미커버(mock으로 불가): 실제 AVAudioSession 인터럽트, 라우트 변경 시 위상 유지, 샘플레이트 변경 후 세션 복구

**네이티브 구현 후 플랫폼 테스트 필요.** JS 테스트로 대체할 수 없다.

### G-P1-5. 이미지 크롭 실패 — **부분 커버**

`imageGateway.test.ts`가 `ImageWorkflowError("crop-failed")` 발생을 검증한다. 그러나 실패가 `PracticeFlowState.failCrop`을 거쳐 UI 복구 상태에 도달하는 경로는 미검증이었다.

→ `applicationState.test.ts`에 플로우 레벨 실패·복구 테스트 추가 (RF-009)

### G-P1-6. 출력 장치 변경 — **부분 커버**

`applicationState.test.ts`의 "keeps output route and interruption state outside playback state"가 store 분리를 검증한다. 실제 라우트 변경 처리는 네이티브 영역이다(G-P1-4와 동일한 한계).

### G-P1-7. 권한 blocked 전이 — **보강 완료**

기존 테스트는 `denied` + `canAskAgain` 조합만 검증했다. `canAskAgain: false` → `blocked` 전이, `reset` 후 `unknown` 복귀가 미검증이었다.

→ `applicationState.test.ts`에 추가 (RF-009)

### G-P1-8. 편집기 draft 복구 — **보강 완료**

`discard()`가 baseline으로 되돌리는 동작과, baseline이 없을 때(신규 카드) draft를 비우는 동작이 미검증이었다. UX-004(뒤로 가기 데이터 손실)와 직결된 로직이다.

→ `applicationState.test.ts`에 추가 (RF-009)

### G-P1-9. 플로우 가드 — **보강 완료**

`PracticeFlowStore`의 순서 강제(크롭 전 setup 불가, setup 전 player 불가)가 미검증이었다.

→ `applicationState.test.ts`에 추가 (RF-009)

## 4. P2 갭

| 항목                  | 상태              | 비고                                                                                                                  |
| --------------------- | ----------------- | --------------------------------------------------------------------------------------------------------------------- |
| 접근성 Snapshot       | **미작성**        | 스냅샷은 카피 변경마다 깨진다. TST-001의 교훈에 따라 스냅샷 대신 `accessibilityRole`/`accessibilityState` 단언을 권장 |
| 마이크로카피          | **의도적 미작성** | 카피는 불변 계약이 아니다(UI_CONTRACTS). 카피를 테스트로 고정한 것이 TST-001 실패의 원인이었다. 반복하지 않는다       |
| Empty State           | **부분 커버**     | `screens.ui.test.tsx`가 권한/오디오 상태를 검증. 빈 라이브러리 상태는 미검증                                          |
| 테마와 동적 글자 크기 | **미작성**        | UI-001(ThemeProvider 미마운트) 수정 후 다크 테마 렌더 테스트 추가 가능. Dynamic Type은 실기기 검증 영역               |
| 애니메이션 줄이기     | **테스트 불가**   | 기능 미구현 (A11Y-004)                                                                                                |

## 5. 테스트 전략에 대한 권고

### 카피를 테스트 앵커로 쓰지 말 것

UI 테스트 5건 실패의 원인은 전부 카피 불일치였다(`BASELINE.md` §3). `UI_CONTRACTS.md`의 불변 계약 목록에 카피는 없다 — 즉 Antigravity가 카피를 바꾸는 것은 정당하며, 그때마다 테스트가 깨지는 구조가 잘못이다.

→ `testID` 또는 접근성 라벨을 앵커로 사용하도록 전환했다 (RF-005).

### mock 테스트의 한계를 테스트 이름에 명시할 것

`audioContracts.test.ts`는 `MockNativeMetronome`을 테스트한다. 이는 **계약 준수**를 증명하지 몰라도 **타이밍 정확성**은 증명하지 않는다. `ARCHITECTURE.md` "Success Boundary"가 이미 명시한 내용이다.

테스트 파일 상단에 이 한계를 주석으로 남길 것을 권장한다. 향후 리뷰어가 "오디오 테스트가 통과한다"를 "오디오가 동작한다"로 오독하는 것을 막는다.

### 배선 PR의 필수 테스트

ARC-001 해소 시 다음이 함께 와야 한다:

1. ViewModel이 store 액션을 실제로 호출하는지 (현재는 `noOp`)
2. 화면 언마운트 시 `addBeatListener`/`addPitchListener` 구독이 해제되는지
3. 네이티브 모듈 부재 시 `NativeAudioUnavailableError`가 UI 오류 상태로 표면화되는지 (조용한 mock 폴백 금지)

## 6. 보강 결과

RF-009로 추가한 테스트: **vitest 50 → 74 tests**. 상세는 `REFACTORING_LOG.md` 참조.

| 파일                                                   | 추가 |
| ------------------------------------------------------ | ---: |
| `packages/domain/src/domain.test.ts`                   |  +10 |
| `packages/audio-contracts/src/audioContracts.test.ts`  |   +7 |
| `apps/mobile/src/application/applicationState.test.ts` |   +7 |
