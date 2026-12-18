import { createApp } from "./app.js";
import { readConfig } from "./config.js";
import { createPool } from "./db.js";
import { createShutdown, createRequestTracker } from "./lifecycle.js";
import { createLogger } from "./logger.js";
import { createStore } from "./store.js";
try {
  const config = readConfig(process.env);
  const logger = createLogger({ level: config.logLevel });
  const pool = createPool(config.connectionString);
  pool.on("error", () => logger.error("idle_database_error"));
  const tracker = createRequestTracker();
  let ready = true;
  const app = createApp({
    ...config,
    logger,
    tracker,
    store: createStore(pool),
    getReady: () => ready,
  });
  const server = app.listen(config.port, config.host, () =>
    logger.info("listen", { port: config.port, version: config.releaseVersion }),
  );
  const shutdown = createShutdown({ server, pool, logger, tracker });
  for (const signal of ["SIGINT", "SIGTERM"])
    process.once(signal, async () => {
      ready = false;
      try {
        await shutdown(signal);
        process.exitCode = 0;
      } catch {
        process.exitCode = 1;
        process.exit(1);
      }
    });
} catch {
  createLogger().error("startup_failed");
  process.exitCode = 1;
}
