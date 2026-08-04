import { describe, expect, it } from "vitest";

import { createMeasureCardFixture } from "./index";

describe("createMeasureCardFixture", () => {
  it("creates a valid deterministic 4/4 card and accepts shallow overrides", () => {
    const card = createMeasureCardFixture({ title: "어려운 한 마디" });

    expect(card).toMatchObject({
      id: "measure-card-1",
      title: "어려운 한 마디",
      bpm: 80,
      timeSignature: { totalMeasureTicks: 960 },
    });
    expect(card.rhythmEvents).toHaveLength(4);
  });
});
