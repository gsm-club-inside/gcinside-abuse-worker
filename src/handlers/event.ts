import type { AbuseEventEnvelope } from "../types.js";
import type { AbuseStore } from "../store/types.js";

const REP_DELTA_BY_LEVEL: Record<string, number> = {
  ALLOW: +0.005,
  MONITOR: 0,
  CHALLENGE: -0.02,
  RATE_LIMIT: -0.05,
  TEMP_BLOCK: -0.1,
  HARD_BLOCK: -0.3,
  MANUAL_REVIEW: -0.05,
};

export async function handleAbuseEvent(event: AbuseEventEnvelope, store: AbuseStore): Promise<void> {
  await store.recordEvent(event);

  const delta = REP_DELTA_BY_LEVEL[event.decision.level] ?? 0;
  if (delta !== 0) {
    if (event.subject.userId !== undefined && event.subject.userId !== null) {
      await store.bumpReputation("user", String(event.subject.userId), delta);
    }
    if (event.subject.ipHash) {
      await store.bumpReputation("ip", event.subject.ipHash, delta * 0.5);
    }
    if (event.subject.deviceHash) {
      await store.bumpReputation("device", event.subject.deviceHash, delta * 0.5);
    }
  }

  if (event.decision.level === "TEMP_BLOCK") {
    if (event.subject.userId !== undefined && event.subject.userId !== null) {
      await store.applyTempBlock("user", String(event.subject.userId), 15 * 60);
    } else if (event.subject.ipHash) {
      await store.applyTempBlock("ip", event.subject.ipHash, 15 * 60);
    }
  }

  const contentHash = (event.metadata as Record<string, unknown> | undefined)?.contentHash;
  if (typeof contentHash === "string") {
    await store.recordContentHash(contentHash, event.subject.userId ?? null);
  }
}
