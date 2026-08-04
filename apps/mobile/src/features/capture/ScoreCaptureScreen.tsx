import {
  ActionButton,
  ScreenScaffold,
  StateMessage,
} from "../../components/primitives";
import {
  createScoreCapturePreviewViewModel,
  type ScoreCaptureViewModel,
} from "./viewModel";

export type ScoreCaptureScreenProps = {
  readonly viewModel?: ScoreCaptureViewModel;
};

export function ScoreCaptureScreen({ viewModel }: ScoreCaptureScreenProps) {
  const model = viewModel ?? createScoreCapturePreviewViewModel();
  const isPermissionBlocked = model.status === "permission-blocked";
  return (
    <ScreenScaffold
      title="악보 한 마디 찍기"
      description="사진을 찍거나 보관함에서 골라주세요."
    >
      {model.message ? (
        <StateMessage
          message={model.message}
          status={model.status === "error" ? "error" : "warning"}
        />
      ) : null}
      {isPermissionBlocked ? (
        <ActionButton label="설정 열기" onPress={model.openSettings} />
      ) : (
        <ActionButton
          label={model.status === "capturing" ? "카메라 여는 중" : "사진 찍기"}
          isDisabled={model.status === "capturing"}
          onPress={model.capture}
        />
      )}
      <ActionButton
        label="사진 보관함에서 선택"
        onPress={model.chooseFromLibrary}
      />
      <ActionButton label="취소" onPress={model.cancel} />
    </ScreenScaffold>
  );
}
