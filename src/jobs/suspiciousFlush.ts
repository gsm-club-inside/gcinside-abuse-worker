import type { AbuseStore } from "../store/types.js";

export function createSuspiciousFlushJob(
  store: AbuseStore,
  log: { info: (...a: unknown[]) => void },
) {
  let timer: ReturnType<typeof setInterval> | null = null;
  return {
    start(intervalMs: number) {
      if (timer) return;
      timer = setInterval(async () => {
        const items = await store.flushSuspiciousQueue();
        if (items.length > 0) {
          log.info({ items: items.length }, "suspicious subjects flushed");
        }
      }, intervalMs);
    },
    stop() {
      if (timer) clearInterval(timer);
      timer = null;
    },
  };
}
