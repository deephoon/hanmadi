export type RootTabParamList = {
  PracticeTab: undefined;
  MetronomeTab: undefined;
  TunerTab: undefined;
};

export type MetronomeStackParamList = {
  Metronome: undefined;
  MetronomeSoundLibrary: undefined;
};

export type PracticeStackParamList = {
  PracticeHome: undefined;
  ScoreCapture: undefined;
  ScoreCrop: { readonly sourceImageUri: string };
  MeasureSetup: { readonly croppedImageUri: string };
  RhythmEditor: { readonly draftId: string | null };
  PracticePlayer: { readonly cardId: string };
  MeasureLibrary: undefined;
  Settings: undefined;
  SoundLibrary: undefined;
  ChantLibrary: undefined;
};

export const PRACTICE_ROUTE_NAMES = [
  "PracticeHome",
  "ScoreCapture",
  "ScoreCrop",
  "MeasureSetup",
  "RhythmEditor",
  "PracticePlayer",
  "MeasureLibrary",
  "Settings",
  "SoundLibrary",
  "ChantLibrary",
] as const satisfies readonly (keyof PracticeStackParamList)[];

export type PracticeRouteName = (typeof PRACTICE_ROUTE_NAMES)[number];
