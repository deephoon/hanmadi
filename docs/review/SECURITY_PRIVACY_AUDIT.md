# Security / Privacy Audit

이 앱은 카메라와 마이크를 사용하며, 악보 이미지는 개인이 구매한 저작물의 사진일 수 있다. PRD Privacy 절은 "이미지와 마이크 오디오는 기기에 남는다. 계정·백엔드·분석 업로드·이미지/오디오 로깅 없음"을 약속한다.

## 1. 검사 결과 요약

| 항목                             | 결과                               |
| -------------------------------- | ---------------------------------- |
| 이미지·오디오 외부 전송          | **없음 (통과)**                    |
| 권한 요청 이유 명시              | **미충족 (P0)** — 선언 자체가 없음 |
| 원본 이미지 보관 정책            | **미정의 (P2)**                    |
| 임시 파일 삭제                   | **미정의 (P2)**                    |
| 로그에 파일 경로·민감 데이터     | **없음 (통과)**                    |
| 불필요한 분석 SDK                | **없음 (통과)**                    |
| 불필요한 네트워크 권한           | **없음 (통과)**                    |
| 오류 리포트에 이미지·오디오 포함 | **없음 (통과)**                    |
| 삭제 시 로컬 데이터 정리         | **불완전 (P2)**                    |

## 2. 통과 항목 (검증 근거)

### 네트워크 전송 없음

전체 소스에서 다음 호출이 **0건**이다:

- `fetch(`, `XMLHttpRequest`, `WebSocket`
- `axios`, `ky`, `superagent` 등 HTTP 클라이언트 의존성

`apps/mobile/package.json`의 의존성은 Expo·React Navigation·Reanimated·gesture-handler·SQLite·Zustand·vector-icons뿐이다. 백엔드 클라이언트가 없다.

### 분석·크래시 SDK 없음

Firebase, Sentry, Amplitude, Segment, Bugsnag 등 어떤 텔레메트리 패키지도 설치되어 있지 않다. `app.json`에 관련 플러그인도 없다.

### 로깅 없음

`console.log` / `console.warn` / `console.error` 호출이 **0건**이다. 따라서 로컬 파일 경로(`file:///...`), 이미지 URI, 마이크 샘플이 로그에 남을 경로가 현재 존재하지 않는다.

**주의**: 이는 앱이 아직 아무것도 하지 않기 때문이기도 하다. 배선·네이티브 구현 시 다음을 금지해야 한다:

- 이미지 URI를 포함한 로그
- `PitchSample` 전체를 덤프하는 디버그 로그
- 오류 객체에 원본 파일 경로 첨부

### 오류 페이로드가 안전함

- `RepositoryError`(`MeasureCardRepository.ts:5-17`) — `code`와 메시지만 보유. 메시지에 카드 `id`가 포함되나(`Stored rhythm is invalid for card ${row.id}`) 이는 앱 내부 UUID이며 이미지 경로나 사용자 데이터가 아니다.
- `ImageWorkflowError`(`ImageWorkflowGateway.ts:41-50`) — `code`와 메시지만. 이미지 바이트·URI 미포함.
- `AudioContractError`(`audio-contracts/types.ts:74-84`) — `code`와 메시지만. 오디오 샘플 미포함.

### 권한 상태 모델이 재요청 루프를 만들지 않음

`createPermissionStore`(`createPermissionStore.ts`)가 `denied`(재요청 가능)와 `blocked`(재요청 불가, 설정 열기)를 구분한다. `PermissionState` 컴포넌트도 `blocked`에서 버튼 intent를 `secondary`로 낮춘다. PRD "Permission denial never traps the user in a request loop"에 부합한다.

## 3. SEC-001 — 권한 선언 부재 (P0)

`apps/mobile/app.json` 전문:

```json
{
  "expo": {
    "name": "한마디",
    "slug": "hanmadi",
    "scheme": "hanmadi",
    "version": "0.1.0",
    "orientation": "portrait",
    "userInterfaceStyle": "automatic",
    "newArchEnabled": true,
    "jsEngine": "hermes",
    "ios": {
      "bundleIdentifier": "com.deephoon.hanmadi",
      "supportsTablet": true
    },
    "android": {
      "package": "com.deephoon.hanmadi",
      "predictiveBackGestureEnabled": false
    },
    "plugins": ["expo-sqlite"]
  }
}
```

없는 것:

- `ios.infoPlist.NSCameraUsageDescription`
- `ios.infoPlist.NSMicrophoneUsageDescription`
- `ios.infoPlist.NSPhotoLibraryUsageDescription`
- `android.permissions` — `CAMERA`, `RECORD_AUDIO`

**영향**: iOS는 사용 목적 문자열 없이 권한 API를 호출하면 **즉시 크래시**한다. App Store 심사도 통과할 수 없다. Android는 런타임 권한 요청 자체가 실패한다.

**권장 문구** (PRD "권한 요청 이유가 명확함" 충족):

- 카메라: "악보의 한 마디를 촬영하기 위해 카메라를 사용합니다. 사진은 기기에만 저장됩니다."
- 마이크: "튜너가 악기 음정을 분석하기 위해 마이크를 사용합니다. 소리는 저장되거나 전송되지 않습니다."
- 사진 보관함: "이미 찍어둔 악보 사진을 불러오기 위해 사용합니다."

세 문구 모두 **"기기에만" / "저장되지 않음"** 을 명시해 PRD Privacy 약속을 사용자에게 그대로 전달한다.

**주체**: Codex

## 4. SEC-003 — 데이터 수명주기 미정의 (P2)

### 삭제 시 이미지가 남는다

`SqliteMeasureCardRepository.remove(id)`:

```ts
const result = await this.database.runAsync(
  "DELETE FROM measure_cards WHERE id = ?",
  [id],
);
return result.changes > 0;
```

`rhythm_events`는 `ON DELETE CASCADE`(스키마에 `PRAGMA foreign_keys = ON` 포함)로 정리된다. 그러나 **`cropped_image_uri`가 가리키는 파일 시스템의 이미지는 삭제되지 않는다.**

사용자가 "삭제"를 눌렀는데 악보 사진이 기기에 남는 것은 개인정보 관점에서 약속 위반이다. 장기적으로 저장 공간도 누적된다.

### 원본 이미지 보관 정책 부재

`PracticeFlowState`는 `sourceImageUri`(원본)와 `croppedImageUri`(크롭 결과)를 모두 보유한다. 저장되는 것은 `croppedImageUri`뿐이다. **원본을 앱 디렉터리에 복사하는지, 카메라 롤 참조만 유지하는지, 크롭 후 원본 복사본을 삭제하는지가 어디에도 정의되어 있지 않다.**

### 임시 파일 정리 정책 부재

크롭·회전 중간 산출물이 캐시 디렉터리에 남을 가능성이 있으나, 정리 시점·주체가 미정의다.

**현재 실제 위험은 0이다** — 이미지 파이프라인이 아직 없기 때문이다(IMG-001). 그러나 구현 시점에 반드시 함께 설계되어야 하며, 나중에 붙이기 어려운 종류의 결정이다.

**권장**:

1. `MeasureCardRepository.remove`가 이미지 정리를 포함하도록 확장하거나, 상위 use case가 두 작업을 원자적으로 수행한다.
2. 크롭 결과는 앱 전용 디렉터리(`FileSystem.documentDirectory`)에 저장하고, 원본 복사본은 크롭 성공 즉시 삭제한다.
3. 앱 시작 시 DB에서 참조되지 않는 고아 이미지를 정리하는 경로를 둔다.
4. 정책을 `docs/architecture/DATA_FLOW.md`에 문서화한다.

**주체**: Codex — `ACR-008`

## 5. SEC-002 — 저장소 이름과 구현 불일치 (P1)

`apps/mobile/src/infrastructure/settings/MmkvSettingsStore.ts`:

```ts
// Temporary in-memory implementation for Expo Go UI testing
export class MmkvSettingsStore implements SettingsStore {
  private readonly storage = new Map<string, string>();
```

`react-native-mmkv` 의존성은 설치되어 있지 않다. 주석이 정직하게 밝히고 있으나 **클래스 이름이 영속 저장을 약속한다.** `STATE_MODEL.md`도 "Small user defaults — Persistence: MMKV"로 선언한다.

보안 관점의 함의: MMKV로 전환할 때 암호화 여부(`MMKV({ encryptionKey })`)를 결정해야 한다. 현재 저장 대상(기본 BPM, 기준음 A4, 화면 켜짐 유지)은 민감하지 않으므로 암호화가 필수는 아니나, 결정은 명시적으로 기록되어야 한다.

또한 `InMemorySettingsStore`가 별도로 존재하므로 현재는 동일 성격의 구현이 중복된 상태다.

**주체**: Codex

## 6. 배선·구현 시 재검증 체크리스트

현재 "통과"로 기록된 항목 중 다수는 **기능이 없기 때문에 통과**한 것이다. 다음 시점에 반드시 재검증한다.

| 시점                   | 재검증 항목                                                                                 |
| ---------------------- | ------------------------------------------------------------------------------------------- |
| 이미지 파이프라인 구현 | 원본/임시/최종 파일 위치, 삭제 정책, 로그에 URI 미포함, 카메라 롤 쓰기 권한 미요청          |
| 네이티브 오디오 구현   | 마이크 샘플이 디스크·로그에 남지 않음, AVAudioSession 카테고리가 필요 이상 권한을 잡지 않음 |
| 크래시 리포팅 도입 시  | 이미지·오디오·파일 경로가 리포트에 첨부되지 않도록 스크러빙                                 |
| 배선 완료 시           | `console.*` 호출 0건 유지 (lint 규칙으로 강제 권장)                                         |
| 릴리스 빌드            | 네트워크 권한이 자동 추가되지 않았는지 최종 매니페스트 확인                                 |

## 7. 판정

**PRD Privacy 요구를 현재 코드는 위반하지 않는다.** 전송·수집·로깅 경로가 실재하지 않는다.

차단 이슈는 **SEC-001(권한 선언 부재)** 하나이며, 이는 개인정보 유출이 아니라 **기능 불가 및 스토어 제출 불가** 문제다.
