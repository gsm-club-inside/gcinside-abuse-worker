type Level = "debug" | "info" | "warn" | "error";

export interface Logger {
  debug: (...a: unknown[]) => void;
  info: (...a: unknown[]) => void;
  warn: (...a: unknown[]) => void;
  error: (...a: unknown[]) => void;
}

const ORDER: Record<Level, number> = { debug: 10, info: 20, warn: 30, error: 40 };

function activeLevel(): number {
  const env = (process.env.LOG_LEVEL ?? "info").toLowerCase() as Level;
  return ORDER[env] ?? ORDER.info;
}

function format(level: Level, args: unknown[]): string {
  return JSON.stringify({ level, ts: new Date().toISOString(), args });
}

export function createLogger(): Logger {
  const min = activeLevel();
  return {
    debug: (...a) => ORDER.debug >= min && console.log(format("debug", a)),
    info: (...a) => ORDER.info >= min && console.log(format("info", a)),
    warn: (...a) => ORDER.warn >= min && console.warn(format("warn", a)),
    error: (...a) => ORDER.error >= min && console.error(format("error", a)),
  };
}
