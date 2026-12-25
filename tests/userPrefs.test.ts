import { describe, expect, it } from "vitest";
import {
  DEFAULT_PINNED_TOOLS,
  QUICK_RECIPES,
  getFrequentTools,
  movePinnedTool,
  recordToolUsage,
  togglePinnedTool
} from "../src/client/lib/userPrefs";

describe("User preferences & tool recommendation helpers", () => {
  it("toggles and reorders pinned tools cleanly", () => {
    const added = togglePinnedTool(DEFAULT_PINNED_TOOLS, "trim");
    expect(added[0]).toBe("trim");
    expect(added).toContain("convert");

    const movedDown = movePinnedTool(added, "trim", 1);
    expect(movedDown[1]).toBe("trim");

    const removed = togglePinnedTool(movedDown, "trim");
    expect(removed).not.toContain("trim");
  });

  it("tracks tool usage frequency and ranks top tools accurately", () => {
    let usage = recordToolUsage({}, "gif", 1000);
    usage = recordToolUsage(usage, "convert", 2000);
    usage = recordToolUsage(usage, "gif", 3000);
    usage = recordToolUsage(usage, "audio-studio", 4000);

    const top = getFrequentTools(usage, 3);
    expect(top[0].id).toBe("gif");
    expect(top[0].count).toBe(2);
    // Same count (1) -> most recently used comes first
    expect(top[1].id).toBe("audio-studio");
    expect(top[2].id).toBe("convert");
  });

  it("exposes curated quick recipes with valid toolIds and keywords", () => {
    expect(QUICK_RECIPES.length).toBeGreaterThanOrEqual(8);
    for (const r of QUICK_RECIPES) {
      expect(r.title.length).toBeGreaterThan(2);
      expect(r.keywords.length).toBeGreaterThan(0);
    }
  });
});
