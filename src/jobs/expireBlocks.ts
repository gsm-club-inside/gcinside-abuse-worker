import type { AbuseStore } from "../store/types.js";

export interface ExpireBlocksJob {
  start(intervalMs: number): void;
  stop(): void;
}

export function createExpireBlocksJob(store: AbuseStore, log: { info: (...a: unknown[]) => void }): ExpireBlocksJob {
  let timer: ReturnType<typeof setInterval> | null = null;
  return {
    start(intervalMs: number) {
      if (timer) return;
      timer = setInterval(async () => {
        try {
          const removed = await store.expireTempBlocks();
          if (removed > 0) log.info({ removed }, "expired temp blocks");
        } catch (err) {
          log.info({ err: String(err) }, "expire blocks failed");
        }
      }, intervalMs);
    },
    stop() {
      if (timer) clearInterval(timer);
      timer = null;
    },
  };
}
