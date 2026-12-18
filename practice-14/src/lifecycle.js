import { setTimeout, clearTimeout } from "node:timers";
export function createRequestTracker() {
  let count = 0;
  const listeners = new Set();
  return {
    begin() {
      count++;
    },
    end() {
      if (--count === 0) {
        for (const resolve of listeners) resolve();
        listeners.clear();
      }
    },
    getActive: () => count,
    waitForIdle() {
      return count === 0 ? Promise.resolve() : new Promise((resolve) => listeners.add(resolve));
    },
  };
}
export function createShutdown({ server, pool, logger, tracker, timeoutMs = 10000 }) {
  let pending;
  return function shutdown(signal) {
    if (pending) return pending;
    const close = async () => {
      await new Promise((resolve, reject) =>
        server.close((err) => (err ? reject(err) : resolve())),
      );
      await tracker?.waitForIdle();
      await pool.end();
    };
    let timer;
    const deadline = new Promise((_, reject) => {
      timer = setTimeout(() => {
        server.closeAllConnections?.();
        reject(Error("shutdown_timeout"));
      }, timeoutMs);
    });
    pending = Promise.race([close(), deadline])
      .then(
        () => logger?.info("shutdown_complete", { signal }),
        (error) => {
          logger?.error("shutdown_failed", { signal });
          throw error;
        },
      )
      .finally(() => clearTimeout(timer));
    return pending;
  };
}
