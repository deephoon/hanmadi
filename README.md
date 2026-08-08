# 한마디 (Hanmadi)

악보의 어려운 한 마디를 리듬으로 구성하고 반복 연습하는 로컬 우선 React Native 앱의 MVP 기반 저장소입니다.

## 현재 범위

- 촬영 → 크롭 → 마디 설정 → 리듬 입력 → 저장 → 연습으로 이어지는 연결된 플로우
- 정수 Tick 기반 마디 검증·편집 도메인
- SQLite 카드 저장소와 SQLite key-value 설정 adapter
- 메트로놈·튜너 TurboModule 계약과 deterministic mock
- React Navigation 기반 3개 root tab과 8개 연습 stack route
- 디자인 토큰 schema와 교체 가능한 기반 컴포넌트 계약

AVAudioEngine, Oboe, 네이티브 피치 검출은 아직 구현되지 않았습니다. 오디오 mock은 소리·마이크·오디오 정확도를 제공하지 않으며, 네이티브 구현이 없으면 화면은 `unavailable` 상태를 표시합니다.

촬영·크롭은 VisionKit/ML Kit 문서 스캐너가 아니라 OS 이미지 픽커·편집기와 Expo image manipulator로 동작합니다.

## 요구 환경

- Node.js 22 (`.nvmrc`)
- npm 10 이상
- iOS: Xcode와 CocoaPods (Custom Development Build 경로)
- Android: JDK 17과 Android SDK (Custom Development Build 경로)

기본 실행 경로는 Expo Custom Development Build와 커밋된 prebuild 프로젝트입니다. Xcode·Android SDK 없이 화면과 플로우만 확인하려면 아래 Expo Go 경로를 사용합니다.

## 시작

```bash
npm ci
npm run native:prebuild # app.json 변경 후 native project를 재생성할 때만 실행
npm run ios
# 또는
npm run android
```

이미 설치된 custom development client에 Metro만 연결하려면:

```bash
npm start
```

기기 실행에서는 촬영·크롭·설정·리듬 편집·저장·재열기·연습 흐름이 실제 로컬 저장소에 연결됩니다. 테스트와 독립 화면 preview만 deterministic mock ViewModel을 사용합니다.

`native:prebuild`는 생성된 `ios`/`android` 내용을 갱신할 수 있으므로 수동 native 코드가 추가된 뒤에는 diff를 검토하지 않고 실행하지 않습니다. 일반 bundle 검증인 `npm run build`는 prebuild를 자동 실행하지 않습니다.

## Expo Go로 실행 (UI·플로우 preview 전용)

Expo Go 앱만으로 실행합니다. Xcode나 Android SDK가 필요 없습니다.

> **iOS는 현재 불가합니다.** App Store의 Expo Go는 2026-08-07 기준 54.0.2이며 SDK 54까지만 지원합니다. 이 저장소는 SDK 57이므로 iOS Expo Go에서는 "Project is incompatible with this version of Expo Go"가 표시됩니다. 앱을 업데이트해도 해소되지 않습니다 — 스토어에 더 높은 버전이 없습니다. iOS에서는 아래 웹 미리보기나 Custom Development Build를 사용하십시오. Android Expo Go는 스토어 버전이 SDK 57(클라이언트 57.0.3) 이상일 때만 동작합니다.
>
> 현재 지원 상태 확인:
>
> ```bash
> curl -s https://api.expo.dev/v2/versions/latest | grep -o '"57.0.0":{[^}]*}'   # SDK 57이 요구하는 클라이언트 버전
> curl -s "https://itunes.apple.com/lookup?id=982107779" | grep -o '"version":"[^"]*"' | head -1   # App Store 실제 버전
> ```

```bash
npm ci
npm run start:go        # 오디오는 unavailable로 표시됨
npm run start:go:mock   # 결정적 mock 오디오 (무음)
```

터미널 QR 코드를 Expo Go로 스캔합니다.

**Expo Go에서 동작하는 것**: 화면·네비게이션·디자인 시스템, 사진 선택·촬영·크롭, 마디 설정, 리듬 편집(탭·드래그·undo/redo), SQLite 저장·재열기·삭제.

**Expo Go에서 동작하지 않는 것**: 소리 전부. `HanmadiMetronome`·`HanmadiTuner` Turbo Module은 Expo Go 클라이언트에 링크되어 있지 않으므로 `TurboModuleRegistry.get()`이 `null`을 반환하고, 화면은 조용한 mock 폴백 대신 `unavailable` 상태를 표시합니다. 튜너의 마이크 분석도 동일합니다.

**Expo Go는 릴리스 검증 경로가 아닙니다.** 오디오 지연, 누적 타이밍 오차, 인터럽트 동작, 실제 권한 흐름은 Custom Development Build에서만 검증됩니다. ADR-001을 참조하십시오.

## 웹 브라우저 미리보기 (레이아웃·플로우 확인 전용)

```bash
npm ci
npm run web
```

브라우저에서 `http://localhost:8081`을 엽니다.

웹에서는 `createDeviceAppContainer.web.ts`가 기기 어댑터 대신 in-memory 구현을 사용합니다. `expo-sqlite`는 브라우저에서 WASM worker가 필요하고 `expo-file-system`에는 document 디렉터리가 없기 때문입니다. **마디와 설정이 저장되지 않으며 새로고침하면 사라집니다.** 앱은 시작 시 콘솔에 이 사실을 경고합니다.

오디오는 네이티브와 동일한 경로로 해석됩니다. 브라우저에는 Turbo Module이 없으므로 화면은 mock을 조용히 재생하지 않고 `unavailable`을 표시합니다.

## 검증

```bash
npm run lint
npm run typecheck
npm test
npm run test:ui
npm run build
```

React Native Codegen spec만 빠르게 검증하려면:

```bash
node node_modules/@react-native/codegen/lib/cli/combine/combine-js-to-schema-cli.js \
  /tmp/hanmadi-native-schema.json \
  apps/mobile/src/native/specs/NativeMetronome.ts \
  apps/mobile/src/native/specs/NativeTuner.ts \
  -l HanmadiNativeSpec
```

## 구조

```text
apps/mobile                 React Native app, state, adapters, screens, native projects
packages/domain             pure tick-based music domain
packages/audio-contracts    native audio interfaces and deterministic mocks
packages/design-tokens      semantic token and UI Props schemas
packages/test-utils         deterministic fixtures
docs/product                product requirements
docs/architecture           boundaries, flows, state, native contracts
docs/adr                    accepted architecture decisions
docs/design                 UI implementation contracts
docs/handoff                agent handoff and structural issues
docs/review                 Claude architecture change requests
```

협업과 브랜치·PR 규칙은 [`docs/GITHUB_WORKFLOW_RULES.md`](docs/GITHUB_WORKFLOW_RULES.md), UI 구현 순서는 [`docs/handoff/CODEX_TO_ANTIGRAVITY.md`](docs/handoff/CODEX_TO_ANTIGRAVITY.md)를 먼저 확인하십시오.
