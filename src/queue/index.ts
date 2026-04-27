import { memoryQueue } from "./memory.js";
import type { QueueConsumer } from "./types.js";

export function loadQueueConsumer(): QueueConsumer {
  const url = process.env.QUEUE_URL ?? "memory://";
  if (url === "memory://" || !url) return memoryQueue;
  // TODO: implement other transports — sqs://, redis://, kafka://, nats://
  throw new Error(`Unsupported QUEUE_URL: ${url}. Implement adapter or use memory://.`);
}
