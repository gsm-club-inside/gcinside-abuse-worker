import { loadQueueConsumer } from "./queue/index.js";
import { handleAbuseEvent } from "./handlers/event.js";
import { defaultAbuseStore } from "./store/memory.js";
import { createExpireBlocksJob } from "./jobs/expireBlocks.js";
import { createSuspiciousFlushJob } from "./jobs/suspiciousFlush.js";
import { createLogger } from "./logger.js";

async function main() {
  const log = createLogger();
  log.info("gcinside-abuse-worker starting");

  const queue = loadQueueConsumer();
  const expireJob = createExpireBlocksJob(defaultAbuseStore, log);
  const suspiciousJob = createSuspiciousFlushJob(defaultAbuseStore, log);
  const intervalMs = Number(process.env.TEMP_BLOCK_SCAN_INTERVAL_MS ?? 60_000);
  expireJob.start(intervalMs);
  suspiciousJob.start(intervalMs);

  const shutdown = async () => {
    log.info("shutting down");
    expireJob.stop();
    suspiciousJob.stop();
    await queue.close();
    process.exit(0);
  };
  process.on("SIGINT", shutdown);
  process.on("SIGTERM", shutdown);

  await queue.consume(async (event) => {
    try {
      await handleAbuseEvent(event, defaultAbuseStore);
    } catch (err) {
      log.error({ err: String(err) }, "handler failed");
    }
  });
}

if (process.env.NODE_ENV !== "test") {
  main().catch((err) => {
    console.error(err);
    process.exit(1);
  });
}
