import type { AbuseEventEnvelope } from "../types.js";
import type { QueueConsumer, QueueProducer } from "./types.js";

class MemoryQueue implements QueueConsumer, QueueProducer {
  private buffer: AbuseEventEnvelope[] = [];
  private waiters: Array<(e: AbuseEventEnvelope) => void> = [];
  private closed = false;

  async publish(event: AbuseEventEnvelope): Promise<void> {
    const w = this.waiters.shift();
    if (w) w(event);
    else this.buffer.push(event);
  }

  async consume(handler: (event: AbuseEventEnvelope) => Promise<void>): Promise<void> {
    while (!this.closed) {
      const event = await this.next();
      if (!event) break;
      try {
        await handler(event);
      } catch {
        // dead-letter placeholder; in real queue we'd nack/retry.
      }
    }
  }

  private next(): Promise<AbuseEventEnvelope | null> {
    if (this.closed) return Promise.resolve(null);
    const buf = this.buffer.shift();
    if (buf) return Promise.resolve(buf);
    return new Promise((resolve) => {
      this.waiters.push(resolve);
    });
  }

  async close(): Promise<void> {
    this.closed = true;
    for (const w of this.waiters) w(null as unknown as AbuseEventEnvelope);
    this.waiters = [];
  }
}

const g = globalThis as unknown as { abuseMemoryQueue?: MemoryQueue };
export const memoryQueue: MemoryQueue = g.abuseMemoryQueue ?? new MemoryQueue();
if (!g.abuseMemoryQueue) g.abuseMemoryQueue = memoryQueue;
