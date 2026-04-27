import type { AbuseEventEnvelope } from "../types.js";

export interface AbuseStore {
  recordEvent(event: AbuseEventEnvelope): Promise<void>;
  bumpReputation(scope: "user" | "ip" | "device", identity: string, delta: number): Promise<number>;
  applyTempBlock(scope: "user" | "ip" | "device", identity: string, ttlSec: number): Promise<void>;
  expireTempBlocks(): Promise<number>;
  recordContentHash(hash: string, userId: number | null): Promise<number>;
  flushSuspiciousQueue(): Promise<{ subject: string; score: number; eventCount: number }[]>;
}
