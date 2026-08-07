import { PracticePlayerScreen } from "./PracticePlayerScreen";
import { usePracticePlayerViewModel } from "./usePracticePlayerViewModel";

export type ConnectedPracticePlayerScreenProps = {
  readonly cardId: string;
};

export function ConnectedPracticePlayerScreen({
  cardId,
}: ConnectedPracticePlayerScreenProps) {
  return (
    <PracticePlayerScreen viewModel={usePracticePlayerViewModel({ cardId })} />
  );
}
