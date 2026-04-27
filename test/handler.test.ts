import { describe, it, expect } from "vitest";
import { InMemoryAbuseStore } from "../src/store/memory.js";
import { handleAbuseEvent } from "../src/handlers/event.js";
import type { AbuseEventEnvelope } from "../src/types.js";

const baseEvent = (over: Partial<AbuseEventEnvelope> = {}): AbuseEventEnvelope => ({
  id: "e1",
  occurredAt: new Date().toISOString(),
  action: "create_post",
  subject: { userId: 1, ipHash: "iph", deviceHash: "dvh", sessionId: "s" },
  decision: {
    score: 0.7,
    level: "CHALLENGE",
    reasons: [{ code: "burst_requests_30" }],
    ruleVersion: "rules-v1",
    modelVersion: "mock-risk-v1",
  },
  metadata: { contentHash: "abcd1234" },
  ...over,
});

describe("handleAbuseEvent", () => {
  it("records the event and bumps reputations down on CHALLENGE", async () => {
    const store = new InMemoryAbuseStore();
    await handleAbuseEvent(baseEvent(), store);
    const r = await store.bumpReputation("user", "1", 0);
    expect(r).toBeLessThan(0.5);
  });

  it("applies a temp block on TEMP_BLOCK level", async () => {
    const store = new InMemoryAbuseStore();
    await handleAbuseEvent(baseEvent({ decision: { ...baseEvent().decision, level: "TEMP_BLOCK" } }), store);
    expect(await store.expireTempBlocks()).toBe(0); // no expired yet
  });

  it("counts duplicate content occurrences", async () => {
    const store = new InMemoryAbuseStore();
    await handleAbuseEvent(baseEvent(), store);
    const c = await handleAbuseEvent(baseEvent(), store).then(() => store.recordContentHash("abcd1234", 1));
    expect(c).toBeGreaterThanOrEqual(3);
  });
});
