import type { AbuseEventEnvelope } from "../types.js";
import type { AbuseStore } from "./types.js";

interface Block { until: number }

export class InMemoryAbuseStore implements AbuseStore {
  private events: AbuseEventEnvelope[] = [];
  private reputations = new Map<string, number>();
  private blocks = new Map<string, Block>();
  private contentHashes = new Map<string, { count: number; userId: number | null }>();
  private suspiciousScore = new Map<string, { score: number; eventCount: number }>();

  async recordEvent(event: AbuseEventEnvelope) {
    this.events.push(event);
    if (this.events.length > 10_000) this.events.shift();

    const key = subjectKey(event);
    if (key) {
      const cur = this.suspiciousScore.get(key) ?? { score: 0, eventCount: 0 };
      cur.score += event.decision.score;
      cur.eventCount += 1;
      this.suspiciousScore.set(key, cur);
    }
  }

  async bumpReputation(scope: "user" | "ip" | "device", identity: string, delta: number) {
    const k = `${scope}:${identity}`;
    const cur = this.reputations.get(k) ?? 0.5;
    const next = Math.max(0, Math.min(1, cur + delta));
    this.reputations.set(k, next);
    return next;
  }

  async applyTempBlock(scope: "user" | "ip" | "device", identity: string, ttlSec: number) {
    this.blocks.set(`${scope}:${identity}`, { until: Date.now() + ttlSec * 1000 });
  }

  async expireTempBlocks(): Promise<number> {
    const now = Date.now();
    let removed = 0;
    for (const [k, v] of this.blocks.entries()) {
      if (v.until <= now) {
        this.blocks.delete(k);
        removed++;
      }
    }
    return removed;
  }

  async recordContentHash(hash: string, userId: number | null): Promise<number> {
    const cur = this.contentHashes.get(hash) ?? { count: 0, userId };
    cur.count++;
    if (userId !== null) cur.userId = userId;
    this.contentHashes.set(hash, cur);
    return cur.count;
  }

  async flushSuspiciousQueue() {
    const out: { subject: string; score: number; eventCount: number }[] = [];
    for (const [subject, v] of this.suspiciousScore.entries()) {
      if (v.score >= 1.5 && v.eventCount >= 3) {
        out.push({ subject, score: v.score, eventCount: v.eventCount });
      }
    }
    this.suspiciousScore.clear();
    return out;
  }
}

function subjectKey(e: AbuseEventEnvelope): string | null {
  if (e.subject.userId !== undefined && e.subject.userId !== null) return `user:${e.subject.userId}`;
  if (e.subject.sessionId) return `session:${e.subject.sessionId}`;
  if (e.subject.ipHash) return `ip:${e.subject.ipHash}`;
  if (e.subject.deviceHash) return `device:${e.subject.deviceHash}`;
  return null;
}

const g = globalThis as unknown as { abuseStore?: AbuseStore };
export const defaultAbuseStore: AbuseStore = g.abuseStore ?? new InMemoryAbuseStore();
if (!g.abuseStore) g.abuseStore = defaultAbuseStore;
