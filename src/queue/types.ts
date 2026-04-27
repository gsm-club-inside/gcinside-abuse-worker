import type { AbuseEventEnvelope } from "../types.js";

export interface QueueConsumer {
  consume(handler: (event: AbuseEventEnvelope) => Promise<void>): Promise<void>;
  close(): Promise<void>;
}

export interface QueueProducer {
  publish(event: AbuseEventEnvelope): Promise<void>;
}
