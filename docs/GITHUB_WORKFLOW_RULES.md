# GitHub Workflow Rules

> 프로젝트: 한마디(Hanmadi)
> 적용 대상: 개발자, Codex, Antigravity, Claude 및 자동화 도구
> 목적: 아키텍처·UI·검수 작업의 충돌을 방지하고, 모든 변경을 추적·검증 가능한 형태로 관리한다.

---

## 1. 운영 원칙

이 저장소는 다음 세 역할을 명확히 분리하여 운영한다.

| 역할                   | 담당          | 핵심 책임                             |
| -------------------- | ----------- | --------------------------------- |
| Architecture & Core  | Codex       | 아키텍처, 도메인, 상태, 저장소, 네이티브 모듈 계약    |
| UI & Visual Frontend | Antigravity | UX, 디자인 시스템, 화면, 인터랙션, 접근성        |
| Review & Refactoring | Claude      | 코드 검수, 테스트 보강, 성능·보안 점검, 안전한 리팩터링 |

### 핵심 원칙

1. 하나의 파일을 여러 에이전트가 동시에 수정하지 않는다.
2. 아키텍처 변경은 반드시 ADR 또는 Change Request를 남긴다.
3. UI가 도메인 로직을 직접 소유하지 않는다.
4. 리뷰 전에 대규모 리팩터링을 수행하지 않는다.
5. 빌드·테스트를 통과하지 않은 변경은 완료로 간주하지 않는다.
6. Mock, Stub, TODO를 실제 구현 완료로 보고하지 않는다.
7. MVP 범위를 넘어서는 기능은 별도 Issue로 분리한다.
8. `main` 브랜치에 직접 Push하지 않는다.

---

## 2. 협업 FlowDiagram

```text
Issue 생성
   │
   ▼
담당 역할·범위 지정
   │
   ▼
작업 브랜치 생성
   │
   ├─ Codex: feat/architecture-*
   ├─ Antigravity: feat/ui-*
   └─ Claude: review/* 또는 refactor/*
   │
   ▼
코드·문서·테스트 작성
   │
   ▼
Self Review
   │
   ▼
Pull Request 생성
   │
   ▼
CI 검증
   ├─ Lint
   ├─ Typecheck
   ├─ Unit Test
   ├─ UI Test
   └─ Build Validation
   │
   ▼
역할별 Review
   │
   ├─ 구조 변경 → Codex
   ├─ UX 변경 → Antigravity
   └─ 품질 검수 → Claude
   │
   ▼
Squash Merge
   │
   ▼
main
```

---

## 3. 브랜치 전략

### 기본 브랜치

| 브랜치          | 목적                | 직접 Push |
| ------------ | ----------------- | ------: |
| `main`       | 배포 가능한 안정 버전      |      금지 |
| `develop`    | 선택적 통합 브랜치        |      금지 |
| `feat/*`     | 신규 기능             |      허용 |
| `fix/*`      | 일반 버그 수정          |      허용 |
| `hotfix/*`   | 배포 차단 긴급 수정       |  제한적 허용 |
| `refactor/*` | 동작을 변경하지 않는 구조 개선 |      허용 |
| `review/*`   | 리뷰·검수·테스트 보강      |      허용 |
| `docs/*`     | 문서 전용 변경          |      허용 |
| `chore/*`    | 설정·도구·의존성 관리      |      허용 |

`develop` 브랜치는 병렬 작업량이 많을 때만 사용한다. 초기 MVP에서는 `main + 작업 브랜치` 구조를 우선한다.

### 브랜치 이름 규칙

```text
<type>/<issue-number>-<short-description>
```

예시:

```text
feat/12-rhythm-editor
feat/21-native-metronome-contract
fix/34-measure-validation
refactor/42-tuner-state
review/48-accessibility-audit
docs/51-audio-architecture
```

Issue가 없는 긴급 작업:

```text
hotfix/audio-crash-on-resume
```

### 금지되는 브랜치 이름

```text
test
new
temp
final
final-final
my-branch
codex-work
claude-fix
```

브랜치 이름은 작업 내용이 명확하게 드러나야 한다.

---

## 4. 역할별 브랜치 규칙

### Codex

권장 Prefix:

```text
feat/architecture-*
feat/domain-*
feat/native-*
fix/core-*
docs/adr-*
```

Codex는 다음 영역의 소유자다.

```text
packages/domain/
packages/audio-contracts/
apps/mobile/src/application/
apps/mobile/src/infrastructure/
apps/mobile/src/native/
apps/mobile/ios/
apps/mobile/android/
docs/architecture/
docs/adr/
```

Codex는 UI를 시각적으로 재설계하지 않는다.

---

### Antigravity

권장 Prefix:

```text
feat/ui-*
feat/design-system-*
feat/ux-*
fix/ui-*
```

Antigravity는 다음 영역의 소유자다.

```text
apps/mobile/src/features/*/screens/
apps/mobile/src/components/
apps/mobile/src/design-system/
packages/design-tokens/
docs/design/
```

Antigravity는 다음 영역을 직접 변경하지 않는다.

```text
packages/domain/
packages/audio-contracts/
apps/mobile/ios/
apps/mobile/android/
```

구조 변경이 필요하면 다음 파일에 기록한다.

```text
docs/handoff/ANTIGRAVITY_ISSUES.md
```

---

### Claude

권장 Prefix:

```text
review/*
refactor/*
test/*
fix/quality-*
```

Claude는 다음을 담당한다.

* 아키텍처 위반 탐지
* 테스트 누락 탐지
* 접근성 검수
* 성능 검수
* 보안·개인정보 검수
* 안전한 로컬 리팩터링
* Dead Code 제거
* 타입 안정성 개선

다음 변경은 Claude가 직접 수행하지 않고 Change Request로 반환한다.

* Native Module API 전면 변경
* 도메인 모델 전면 변경
* 데이터베이스 구조 전면 변경
* 네비게이션 프레임워크 교체
* 상태 관리 라이브러리 교체
* 핵심 사용자 플로우 변경

변경 요청은 다음 파일에 기록한다.

```text
docs/review/ARCHITECTURE_CHANGE_REQUESTS.md
```

---

## 5. 파일 소유권 규칙

| 경로                                | Primary Owner | Review Owner | 기타 역할             |
| --------------------------------- | ------------- | ------------ | ----------------- |
| `packages/domain/`                | Codex         | Claude       | Antigravity 읽기 전용 |
| `packages/audio-contracts/`       | Codex         | Claude       | Antigravity 읽기 전용 |
| `apps/mobile/src/application/`    | Codex         | Claude       | Antigravity 사용    |
| `apps/mobile/src/infrastructure/` | Codex         | Claude       | Antigravity 변경 금지 |
| `apps/mobile/src/native/`         | Codex         | Claude       | Antigravity 변경 금지 |
| `apps/mobile/ios/`                | Codex         | Claude       | Antigravity 변경 금지 |
| `apps/mobile/android/`            | Codex         | Claude       | Antigravity 변경 금지 |
| `apps/mobile/src/features/`       | Antigravity   | Claude       | Codex 골격 제공       |
| `apps/mobile/src/components/`     | Antigravity   | Claude       | Codex 계약 제공       |
| `apps/mobile/src/design-system/`  | Antigravity   | Claude       | Codex 스키마 제공      |
| `docs/architecture/`              | Codex         | Claude       | Antigravity 읽기    |
| `docs/design/`                    | Antigravity   | Claude       | Codex 검토          |
| `docs/review/`                    | Claude        | Codex        | Antigravity 읽기    |
| `docs/product/`                   | Product Owner | 전체           | 임의 변경 금지          |

### 소유권 충돌 처리

Primary Owner가 아닌 역할이 파일을 변경해야 할 경우:

1. PR 설명에 변경 이유를 작성한다.
2. 해당 파일의 Primary Owner를 Reviewer로 지정한다.
3. 계약 변경 여부를 명시한다.
4. 구조 변경이면 ADR 또는 Change Request를 첨부한다.
5. 승인 없이 Merge하지 않는다.

---

## 6. 커밋 규칙

Conventional Commits 형식을 사용한다.

```text
<type>(<scope>): <summary>
```

### 허용 Type

| Type       | 용도             |
| ---------- | -------------- |
| `feat`     | 사용자 기능 추가      |
| `fix`      | 버그 수정          |
| `refactor` | 동작 변화 없는 구조 개선 |
| `test`     | 테스트 추가·수정      |
| `docs`     | 문서 변경          |
| `style`    | 포맷·스타일 변경      |
| `perf`     | 성능 개선          |
| `chore`    | 설정·의존성·도구 변경   |
| `ci`       | CI/CD 변경       |
| `build`    | 빌드 시스템 변경      |
| `revert`   | 기존 커밋 되돌리기     |

### Scope 예시

```text
domain
rhythm-editor
metronome
tuner
audio
camera
crop
navigation
design-system
accessibility
storage
ci
docs
```

### 좋은 커밋 예시

```text
feat(rhythm-editor): add tick-based measure validation
fix(metronome): preserve playback phase after resume
feat(tuner): add pitch confidence state
refactor(audio): isolate native scheduler adapter
test(domain): cover incomplete 6/8 measures
docs(architecture): add audio clock ADR
```

### 나쁜 커밋 예시

```text
update
fix bug
final
working
UI done
claude fixes
codex update
```

### 커밋 작성 원칙

* 제목은 명령형으로 작성한다.
* 제목 끝에 마침표를 사용하지 않는다.
* 한 커밋에는 하나의 논리적 변경만 포함한다.
* 포맷 변경과 기능 변경을 가능하면 분리한다.
* 자동 생성 파일만 변경된 커밋을 명확하게 표시한다.
* 테스트가 필요한 변경에는 테스트를 함께 커밋한다.

---

## 7. Pull Request 규칙

모든 변경은 Pull Request를 통해 병합한다.

### PR 제목

```text
<type>(<scope>): <summary>
```

예시:

```text
feat(rhythm-editor): implement tap and drag input
fix(tuner): stabilize low-confidence pitch display
refactor(metronome): separate playback state from UI state
```

### PR 크기

권장 기준:

* 변경 파일: 15개 이하
* 순수 코드 변경: 500라인 이하
* 하나의 핵심 목적
* 리뷰 가능한 단위

500라인을 초과하는 경우 PR 설명에 분할하지 못한 이유를 작성한다.

자동 생성 파일, Lock File, Snapshot은 라인 수 판단에서 별도로 표시한다.

### PR 설명 템플릿

````markdown
## Summary

이 PR이 해결하는 문제와 결과를 2~4문장으로 작성합니다.

## Related Issue

Closes #이슈번호

## Owner

- Primary: Codex / Antigravity / Claude / Human
- Review: Codex / Antigravity / Claude / Human

## Changes

- 변경 사항 1
- 변경 사항 2
- 변경 사항 3

## Out of Scope

- 이번 PR에서 의도적으로 처리하지 않은 항목

## Architecture Impact

- [ ] 아키텍처 변경 없음
- [ ] 기존 ADR 준수
- [ ] 신규 ADR 필요
- [ ] Native Module 계약 변경
- [ ] 데이터 마이그레이션 필요

관련 문서:

- `docs/adr/...`
- `docs/review/...`

## UX Impact

- [ ] UX 변경 없음
- [ ] 화면 변경
- [ ] 사용자 플로우 변경
- [ ] 마이크로카피 변경
- [ ] 접근성 변경

## Validation

- [ ] Lint
- [ ] Typecheck
- [ ] Unit Test
- [ ] UI Test
- [ ] iOS Build
- [ ] Android Build
- [ ] 수동 테스트

실행 결과:

```text
검증 명령과 결과를 작성합니다.
````

## Screenshots

UI 변경이 있는 경우 Before/After 이미지를 첨부합니다.

## Risks

* 예상 가능한 장애
* 엣지케이스
* 롤백 시 주의사항

## Checklist

* [ ] MVP 범위를 벗어나지 않음
* [ ] Mock을 실제 구현으로 표시하지 않음
* [ ] 불필요한 의존성을 추가하지 않음
* [ ] 테스트를 추가하거나 기존 테스트로 검증함
* [ ] 문서가 코드와 일치함
* [ ] 민감한 데이터가 포함되지 않음

````

---

## 8. PR 리뷰 규칙

### 리뷰 우선순위

```text
P0: 크래시, 데이터 손실, 오디오 타이밍 오류, 보안 문제
P1: 핵심 기능 오류, 접근성 차단, 상태 관리 오류
P2: 유지보수성, 성능 저하, UX 불편
P3: 네이밍, 코드 스타일, 선택적 개선
````

### 리뷰 코멘트 Prefix

| Prefix         | 의미             |
| -------------- | -------------- |
| `[BLOCKER]`    | Merge 전 반드시 수정 |
| `[MAJOR]`      | 중요 수정 필요       |
| `[MINOR]`      | 작은 개선          |
| `[QUESTION]`   | 의도 확인          |
| `[SUGGESTION]` | 선택적 제안         |
| `[NIT]`        | 스타일 수준         |
| `[PRAISE]`     | 좋은 구현 강조       |

예시:

```text
[BLOCKER] UI Timer가 다음 클릭 재생을 직접 예약하고 있습니다.
네이티브 오디오 스케줄러가 마스터 클럭이 되어야 합니다.
```

```text
[MAJOR] 드래그앤드롭 외에 키보드 또는 탭 기반 입력 경로가 없습니다.
접근 가능한 대체 입력을 추가해야 합니다.
```

### 리뷰어 책임

* 취향이 아니라 요구사항과 근거를 기준으로 리뷰한다.
* 이미 논의된 결정을 반복해서 뒤집지 않는다.
* 수정 방향을 제시한다.
* 구조적 문제와 스타일 문제를 구분한다.
* 승인 여부를 명확히 표시한다.
* 리뷰 중 새로운 기능을 요구하지 않는다.

---

## 9. Merge 규칙

### 기본 Merge 방식

```text
Squash and Merge
```

PR의 커밋이 이미 의미 있게 정리되어 있고 히스토리 보존 가치가 있을 때만 Rebase Merge를 허용한다.

Merge Commit은 릴리스 브랜치 또는 대규모 통합 작업에서만 사용한다.

### Merge 조건

다음 조건을 모두 충족해야 한다.

* [ ] 필수 Reviewer 승인
* [ ] 모든 CI 통과
* [ ] 충돌 없음
* [ ] Blocker 코멘트 해결
* [ ] 관련 테스트 통과
* [ ] UI 변경 시 스크린샷 첨부
* [ ] 아키텍처 변경 시 ADR 첨부
* [ ] Mock·Stub 상태 명시
* [ ] 관련 문서 갱신
* [ ] PR 범위가 Issue와 일치

### Merge 금지 조건

* 실패한 테스트가 있음
* TypeScript 오류가 있음
* iOS 또는 Android 빌드가 실패함
* 임시 디버그 로그가 남아 있음
* API Key 또는 민감 정보가 포함됨
* 구현되지 않은 기능을 완료로 표시함
* 승인되지 않은 아키텍처 변경이 있음
* 범위를 벗어난 대규모 변경이 포함됨

---

## 10. `main` 브랜치 보호 규칙

GitHub Branch Protection에서 다음을 적용한다.

* Pull Request 없이 Merge 금지
* 최소 승인 1명 이상
* Code Owner 승인 필수
* 새 Commit Push 시 기존 승인 무효화
* Conversation 해결 필수
* Status Check 통과 필수
* Force Push 금지
* Branch 삭제 금지
* 관리자 우회 최소화
* Linear History 유지
* Signed Commit은 팀 운영 여건에 따라 적용

### 필수 Status Check

```text
lint
typecheck
unit-test
ui-test
ios-build
android-build
dependency-audit
```

초기 단계에서 네이티브 빌드 비용이 큰 경우 다음으로 축소할 수 있다.

```text
lint
typecheck
unit-test
android-build-debug
ios-build-simulator
```

---

## 11. CI 규칙

모든 PR에서 최소 다음 검증을 실행한다.

```text
Install
  ↓
Lint
  ↓
Typecheck
  ↓
Unit Test
  ↓
UI Test
  ↓
iOS Build Validation
  ↓
Android Build Validation
```

### CI 실패 처리

* 실패한 CI를 무시하고 Merge하지 않는다.
* Flaky Test는 단순 재실행으로 숨기지 않는다.
* Flaky Test 발견 시 별도 Issue를 생성한다.
* 임시 Skip은 이유·담당자·제거 기한을 기록한다.

예시:

```ts
// TODO(#124): Android audio interruption mock 안정화 후 skip 제거
```

기한 없는 TODO는 허용하지 않는다.

---

## 12. Issue 규칙

모든 구현 작업은 가능한 한 Issue에서 시작한다.

### Issue 제목

```text
[Feature] Add rhythm token drag-and-drop
[Bug] Metronome loses phase after resume
[Refactor] Separate tuner display from analysis state
[Design] Define tuner error and empty states
[Docs] Document native audio lifecycle
```

### Issue 필수 내용

```markdown
## Problem

현재 무엇이 문제인지 작성합니다.

## Goal

완료되었을 때 사용자가 얻는 결과를 작성합니다.

## Scope

이번 Issue에서 처리할 범위를 작성합니다.

## Non-goal

처리하지 않을 범위를 작성합니다.

## Acceptance Criteria

- [ ] 조건 1
- [ ] 조건 2
- [ ] 조건 3

## Owner

Codex / Antigravity / Claude / Human

## Dependencies

선행 Issue 또는 관련 문서

## Risks

기술·UX·성능·보안 리스크
```

---

## 13. Architecture Decision Record 규칙

다음 변경은 ADR이 필요하다.

* 핵심 프레임워크 선택
* 상태 관리 방식 변경
* 저장소 변경
* Native Module API 변경
* 오디오 엔진 변경
* Tick 모델 변경
* 네비게이션 구조 변경
* 데이터 모델의 호환성 깨짐
* 플랫폼별 구현 분기
* 주요 외부 라이브러리 도입

### ADR 파일명

```text
docs/adr/ADR-<number>-<short-title>.md
```

예시:

```text
ADR-001-react-native-stack.md
ADR-002-native-audio-clock.md
ADR-003-local-storage.md
ADR-004-rhythm-tick-model.md
```

### ADR 상태

```text
Proposed
Accepted
Superseded
Deprecated
Rejected
```

---

## 14. 아키텍처 변경 요청 규칙

Codex 이외의 작업자가 아키텍처 변경 필요성을 발견한 경우 직접 대규모 변경하지 않는다.

다음 형식으로 기록한다.

```markdown
## Change Request ID

ACR-001

## 발견자

Claude / Antigravity / Human

## 문제

현재 구조에서 발생하는 문제

## 근거

파일, 테스트 결과, 성능 측정 또는 재현 절차

## 사용자 영향

사용자 경험 또는 기능에 미치는 영향

## 제안 변경

권장하는 구조 변경

## 대안

변경하지 않을 경우 가능한 대안

## 영향 범위

- Domain
- Application
- Infrastructure
- Native
- UI
- Storage
- Test

## Breaking Change

Yes / No

## Decision Owner

Codex
```

---

## 15. AI 에이전트 작업 규칙

### 공통 규칙

AI 에이전트는 작업 시작 전 다음 문서를 읽는다.

```text
README.md
docs/product/PRD.md
docs/GITHUB_WORKFLOW_RULES.md
docs/architecture/ARCHITECTURE.md
docs/handoff/
```

AI 에이전트는 다음 행동을 금지한다.

* 요구사항에 없는 기능 추가
* 전체 저장소를 이유 없이 재작성
* 담당자가 다른 파일을 무단 변경
* 테스트를 삭제하여 CI 통과
* 오류를 `any`, `@ts-ignore`로 숨기기
* 실패한 기능을 Mock으로 대체하고 완료 표시
* Lock File을 불필요하게 재생성
* 대규모 포맷 변경을 기능 변경과 혼합
* 민감 정보를 코드에 삽입
* 빌드하지 않고 성공했다고 보고

### AI 작업 보고 형식

```text
[목표]
[변경 범위]
[변경 파일]
[핵심 결정]
[검증 명령]
[검증 결과]
[미완성 항목]
[리스크]
[다음 담당자]
```

---

## 16. 코드 품질 규칙

### TypeScript

* Strict Mode를 유지한다.
* `any` 사용을 원칙적으로 금지한다.
* 외부 입력은 Runtime Validation을 적용한다.
* Domain 타입과 UI Props 타입을 분리한다.
* Boolean 이름은 `is`, `has`, `can`, `should` Prefix를 사용한다.
* 상태 문자열은 Union Type 또는 Enum으로 제한한다.
* Nullable 상태를 명확하게 처리한다.

### 함수

* 한 함수는 하나의 책임을 가진다.
* Side Effect와 순수 계산을 분리한다.
* Domain 계산은 순수 함수로 작성한다.
* 함수 이름은 행동과 결과를 나타낸다.
* 긴 함수는 논리 단위로 분리한다.
* 조건 분기가 복잡하면 Guard Clause를 사용한다.

### 컴포넌트

* Screen에서 데이터베이스를 직접 호출하지 않는다.
* UI 컴포넌트가 비즈니스 규칙을 소유하지 않는다.
* 재사용 목적이 없는 컴포넌트를 성급하게 공통화하지 않는다.
* Beat 이벤트를 전체 전역 상태에 저장하지 않는다.
* Props가 과도하게 많으면 ViewModel 또는 Compound Component를 검토한다.
* Loading, Empty, Error, Success 상태를 명시한다.

---

## 17. 테스트 규칙

### 테스트 우선순위

| Priority | 대상                                   |
| -------- | ------------------------------------ |
| P0       | 마디 Tick 계산, 오디오 상태, 저장·복구, 권한, 센트 계산 |
| P1       | 드래그, 탭 입력, 인터럽트, 자동 쉼표, 크롭 실패        |
| P2       | 접근성, 마이크로카피, 빈 상태, 애니메이션 설정          |

### 테스트 작성 원칙

* 구현 세부사항보다 사용자 행동과 계약을 검증한다.
* 테스트 이름은 조건과 기대 결과를 명시한다.
* 시간 의존 테스트는 Fake Timer 또는 Clock Adapter를 사용한다.
* 네이티브 모듈은 계약 기반 Mock을 사용한다.
* Snapshot만으로 핵심 동작을 검증하지 않는다.
* 버그 수정 PR에는 재발 방지 테스트를 추가한다.

### 테스트 이름 예시

```text
returns valid when four quarter notes fill a 4/4 measure
rejects a rhythm event that exceeds measure capacity
preserves playback phase after pause and resume
shows microphone permission recovery action when denied
```

---

## 18. 보안·개인정보 규칙

* API Key를 저장소에 Commit하지 않는다.
* `.env` 파일을 Commit하지 않는다.
* 예제 환경 변수는 `.env.example`에 작성한다.
* 악보 이미지와 마이크 입력은 기본적으로 외부 전송하지 않는다.
* 로그에 이미지 경로·사용자 파일·오디오 데이터를 남기지 않는다.
* 카메라·마이크 권한 요청 이유를 명확하게 표시한다.
* 임시 이미지와 오디오 파일의 삭제 정책을 구현한다.
* 사용하지 않는 네트워크 권한과 SDK를 추가하지 않는다.
* 오류 리포트에 사용자 이미지·오디오를 첨부하지 않는다.

---

## 19. 의존성 규칙

새로운 패키지를 추가하기 전에 다음을 확인한다.

* 기존 코드로 해결 가능한가
* 유지보수되고 있는가
* React Native New Architecture를 지원하는가
* iOS·Android에서 모두 동작하는가
* 라이선스 문제가 없는가
* 패키지 크기가 합리적인가
* 네이티브 빌드에 미치는 영향은 무엇인가
* 보안 취약점이 있는가

PR 설명에 다음을 작성한다.

```markdown
## Dependency Decision

- Package:
- Purpose:
- Alternatives:
- Bundle impact:
- Native impact:
- License:
- Maintenance status:
```

---

## 20. 문서 동기화 규칙

코드 변경에 따라 관련 문서를 함께 수정한다.

| 변경               | 필수 문서                     |
| ---------------- | ------------------------- |
| 아키텍처 변경          | `docs/architecture/`, ADR |
| Native Module 변경 | `NATIVE_MODULES.md`       |
| 사용자 플로우 변경       | `UX_FLOW.md`, `PRD.md`    |
| 디자인 토큰 변경        | `DESIGN_SYSTEM.md`        |
| 마이크로카피 변경        | `MICROCOPY.md`            |
| 리뷰 결과            | `docs/review/`            |
| 역할 간 전달          | `docs/handoff/`           |

코드와 문서가 충돌하면 실제 동작을 확인한 뒤 문서를 즉시 수정한다.

---

## 21. 릴리스 규칙

버전은 Semantic Versioning을 따른다.

```text
MAJOR.MINOR.PATCH
```

* `MAJOR`: 호환성이 깨지는 변경
* `MINOR`: 하위 호환 신규 기능
* `PATCH`: 하위 호환 버그 수정

### Release Candidate

```text
v0.1.0-rc.1
v0.1.0-rc.2
```

### MVP 릴리스 조건

* [ ] 핵심 플로우 정상 동작
* [ ] P0 이슈 0건
* [ ] 승인되지 않은 P1 이슈 없음
* [ ] Crash-free 핵심 시나리오
* [ ] 주요 도메인 테스트 통과
* [ ] iOS·Android 빌드 통과
* [ ] 카메라·마이크 권한 상태 검증
* [ ] Loading·Empty·Error·Success 상태 구현
* [ ] 개인정보 정책과 권한 설명 확인
* [ ] Mock 기능이 릴리스 화면에 노출되지 않음

---

## 22. OptionsTable

| 운영 방식            | 장점         | 단점               | 선택 기준       |
| ---------------- | ---------- | ---------------- | ----------- |
| `main` 중심        | 단순하고 빠름    | 병렬 작업이 많으면 충돌 가능 | 초기 MVP      |
| `main + develop` | 통합 검증이 쉬움  | 브랜치 관리 증가        | 병렬 기능 3개 이상 |
| Git Flow         | 릴리스 통제가 강함 | 현재 프로젝트에는 과도함    | 대규모 팀       |
| Trunk Based      | 빠른 통합      | 강한 CI와 작은 PR 필요  | 팀 성숙도 상승 후  |

### 현재 권장

```text
main
 ├─ feat/*
 ├─ fix/*
 ├─ refactor/*
 └─ review/*
```

병렬 작업이 증가하면 `develop`을 추가한다.

---

## 23. RiskBox

> 가장 큰 리스크는 Codex, Antigravity, Claude가 각각 전체 저장소를 개선하려 하면서 동일한 코드와 계약을 중복 수정하는 것이다.

### 방지 규칙

* 파일별 Primary Owner를 유지한다.
* 아키텍처 계약은 Codex 승인 없이 변경하지 않는다.
* UI 변경은 Antigravity 검토를 받는다.
* Claude는 리뷰 후 안전한 리팩터링만 수행한다.
* 대규모 변경은 ADR 또는 Change Request를 먼저 작성한다.
* 한 PR에는 하나의 목적만 포함한다.
* AI 에이전트가 생성한 변경도 일반 PR 규칙을 동일하게 적용한다.

---

## 24. Pull Request 완료 정의

PR은 다음 조건을 충족해야 완료된다.

```text
기능 구현
  +
테스트
  +
상태 처리
  +
문서
  +
CI 통과
  +
Reviewer 승인
  =
Done
```

단순히 화면이 보이거나 코드가 컴파일되는 것만으로 완료하지 않는다.

---

## 25. ActionList

### 저장소 초기 설정

* [ ] `main` Branch Protection 적용
* [ ] Squash Merge 기본 설정
* [ ] PR Template 추가
* [ ] Issue Template 추가
* [ ] CODEOWNERS 추가
* [ ] 필수 CI Check 설정
* [ ] Secret Scanning 활성화
* [ ] Dependabot 활성화
* [ ] `docs/adr/` 디렉터리 생성
* [ ] `docs/handoff/` 디렉터리 생성
* [ ] `docs/review/` 디렉터리 생성

### 개발 시작 전

* [ ] Issue 생성
* [ ] Owner 지정
* [ ] Scope와 Non-goal 작성
* [ ] Acceptance Criteria 작성
* [ ] 작업 브랜치 생성
* [ ] 관련 아키텍처·디자인 문서 확인

### PR 생성 전

* [ ] Self Review
* [ ] Lint
* [ ] Typecheck
* [ ] Unit Test
* [ ] UI Test
* [ ] iOS·Android Build Validation
* [ ] 관련 문서 업데이트
* [ ] 임시 로그·TODO 점검
* [ ] 민감 정보 점검
* [ ] PR 범위 점검

---

## 26. 최종 규칙

이 저장소에서 가장 중요한 우선순위는 다음과 같다.

```text
사용자 데이터와 기능 안정성
        >
오디오·리듬 정확성
        >
명확한 아키텍처 경계
        >
사용하기 쉬운 UX
        >
코드 스타일과 개인 취향
```

모든 작업자는 자신의 담당 범위를 존중하고, 다른 영역의 변경이 필요할 경우 코드 우회보다 문서화된 요청과 리뷰 절차를 우선한다.
