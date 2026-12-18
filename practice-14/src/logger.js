import { randomUUID } from "node:crypto";
import { performance } from "node:perf_hooks";
const levels = ["debug", "info", "warn", "error"];
const sensitive = /^(password|authorization|cookie|connectionString)$/i;
function redact(value) {
  if (Array.isArray(value)) return value.map(redact);
  if (value && typeof value === "object")
    return Object.fromEntries(
      Object.entries(value).map(([k, v]) => [k, sensitive.test(k) ? "[REDACTED]" : redact(v)]),
    );
  return value;
}
export function createLogger({
  level = "info",
  output = (line) => process.stdout.write(line),
  clock = () => new Date(),
} = {}) {
  return Object.fromEntries(
    levels.map((severity, i) => [
      severity,
      (event, fields = {}) => {
        if (i >= levels.indexOf(level))
          output(
            JSON.stringify({
              ...redact(fields),
              timestamp: clock().toISOString(),
              level: severity,
              event,
            }) + "\n",
          );
      },
    ]),
  );
}
export function requestLogger({
  logger,
  tracker,
  createRequestId = randomUUID,
  clock = () => performance.now(),
}) {
  return (req, res, next) => {
    const start = clock(),
      requestId = createRequestId(),
      path = req.path;
    res.setHeader("X-Request-Id", requestId);
    tracker?.begin();
    let done = false;
    function finish() {
      if (done) return;
      done = true;
      tracker?.end();
      logger.info("http_request", {
        requestId,
        method: req.method,
        path,
        status: res.statusCode,
        durationMs: clock() - start,
      });
    }
    res.once("finish", finish);
    res.once("close", finish);
    next();
  };
}
