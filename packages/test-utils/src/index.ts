import {
  createTimeSignature,
  type MeasureCard,
  type RhythmEvent,
} from "@hanmadi/domain";

const quarterNoteStarts = [0, 240, 480, 720] as const;

function createQuarterNote(startTick: number, index: number): RhythmEvent {
  return {
    id: `note-${index + 1}`,
    type: "note",
    durationTicks: 240,
    startTick,
    accent: index === 0,
    percussionSound: "stick",
  };
}

export function createMeasureCardFixture(
  overrides: Partial<MeasureCard> = {},
): MeasureCard {
  const timestamp = "2026-08-04T00:00:00.000Z";
  const base: MeasureCard = {
    id: "measure-card-1",
    title: "연습할 한 마디",
    croppedImageUri: "mock://cropped-measure",
    bpm: 80,
    timeSignature: createTimeSignature(4, 4),
    countMode: "both",
    rhythmEvents: quarterNoteStarts.map(createQuarterNote),
    instrumentMode: "percussion",
    practiceSettings: {
      countInBars: 1,
      repeatCount: 4,
      voiceCountEnabled: true,
      rhythmVoiceEnabled: true,
      clickEnabled: true,
      percussionEnabled: false,
      startBpm: 80,
      targetBpm: 80,
      bpmStep: 0,
    },
    createdAt: timestamp,
    updatedAt: timestamp,
  };

  return { ...base, ...overrides };
}
