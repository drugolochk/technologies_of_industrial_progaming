import assert from "node:assert/strict";
import { test } from "node:test";
import { once } from "node:events";
import { createApp } from "../../src/app.js";
import { readConfig } from "../../src/config.js";
import { createLogger } from "../../src/logger.js";
import { createShutdown, createRequestTracker } from "../../src/lifecycle.js";
const env = { DATABASE_URL: "postgresql://localhost/test" };
test("release defaults", () => {
  const c = readConfig(env);
  assert.equal(c.environment, "development");
  assert.equal(c.logLevel, "info");
  assert.equal(c.releaseVersion, "0.0.0-local");
});
test("reject unknown environment and log level", () => {
  for (const key of ["NODE_ENV", "LOG_LEVEL"])
    assert.throws(() => readConfig({ ...env, [key]: "unknown" }));
});
test("validate release version", () => {
  for (const v of ["", "bad version", "a".repeat(65)])
    assert.throws(() => readConfig({ ...env, RELEASE_VERSION: v }));
});
test("production forbids reset", () => {
  for (const v of ["true", "1"])
    assert.throws(() => readConfig({ ...env, NODE_ENV: "production", ENABLE_DEBUG_RESET: v }));
});
async function probe(path, ping, logger) {
  const server = createApp({ store: { ping }, logger, releaseVersion: "1.0.0" }).listen(
    0,
    "127.0.0.1",
  );
  try {
    await once(server, "listening");
    const r = await fetch("http://127.0.0.1:" + server.address().port + path);
    return { status: r.status, body: await r.json(), id: r.headers.get("x-request-id") };
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
}
test("live ignores store", async () => {
  let calls = 0;
  assert.deepEqual(
    (
      await probe("/health/live", () => {
        calls++;
        throw Error();
      })
    ).body,
    { status: "ok" },
  );
  assert.equal(calls, 0);
});
test("ready pings store", async () => {
  let calls = 0;
  const r = await probe("/health/ready", () => {
    calls++;
    return true;
  });
  assert.equal(calls, 1);
  assert.equal(r.status, 200);
  assert.deepEqual(r.body, { status: "ready", version: "1.0.0" });
});
test("unavailable database returns safe 503", async () => {
  const r = await probe("/health/ready", () => {
    throw Error("internal");
  });
  assert.equal(r.status, 503);
  assert.deepEqual(r.body, { status: "not_ready", version: "1.0.0" });
});
test("log level filters output", () => {
  let out = "";
  const l = createLogger({ level: "warn", output: (s) => (out += s) });
  l.debug("a");
  l.info("b");
  l.warn("c");
  assert.equal(JSON.parse(out).event, "c");
});
test("one JSON line with timestamp", () => {
  let out;
  createLogger({ output: (s) => (out = s), clock: () => new Date(0) }).error("failure");
  assert.equal(out.split("\n").length, 2);
  assert.equal(JSON.parse(out).timestamp, new Date(0).toISOString());
});
test("nested sensitive keys are redacted", () => {
  let out;
  createLogger({ output: (s) => (out = s) }).info("event", {
    Authorization: "secret",
    nested: [{ PASSWORD: "secret", cookie: "secret", connectionString: "secret" }],
  });
  assert.ok(!out.includes("secret"));
  assert.equal(JSON.parse(out).nested[0].PASSWORD, "[REDACTED]");
});
test("request id matches log and query is omitted", async () => {
  let out;
  const r = await probe(
    "/health/live?q=private",
    () => true,
    createLogger({ output: (s) => (out = s) }),
  );
  const log = JSON.parse(out);
  assert.ok(r.id);
  assert.equal(log.requestId, r.id);
  assert.equal(log.path, "/health/live");
  assert.equal(log.status, 200);
  assert.ok(log.durationMs >= 0);
});
test("shutdown closes HTTP before pool", async () => {
  const order = [];
  await createShutdown({
    server: {
      close(cb) {
        order.push("http");
        cb();
      },
    },
    pool: {
      end() {
        order.push("pool");
      },
    },
  })("test");
  assert.deepEqual(order, ["http", "pool"]);
});
test("concurrent signals share shutdown", async () => {
  const stop = createShutdown({ server: { close: (cb) => cb() }, pool: { end() {} } });
  const a = stop("SIGINT");
  assert.equal(a, stop("SIGTERM"));
  await a;
});
test("hung HTTP server times out", async () => {
  await assert.rejects(
    createShutdown({ server: { close() {} }, pool: { end() {} }, timeoutMs: 10 })("test"),
    /timeout/,
  );
});
test("variant 6: pool stays open until active requests reach zero", async () => {
  let closed = false;
  const tracker = createRequestTracker();
  tracker.begin();
  tracker.begin();
  const stop = createShutdown({
    tracker,
    server: { close: (cb) => cb() },
    pool: {
      end() {
        closed = true;
      },
    },
  });
  const p = stop("test");
  tracker.end();
  await Promise.resolve();
  assert.equal(tracker.getActive(), 1);
  assert.equal(closed, false);
  tracker.end();
  await p;
  assert.equal(closed, true);
});
