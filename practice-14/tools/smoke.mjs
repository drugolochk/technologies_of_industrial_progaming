import assert from "node:assert/strict";
const base = process.env.SMOKE_BASE_URL || "http://127.0.0.1:5505";
for (const path of ["/health/live", "/health/ready", "/api/tasks"]) {
  const r = await fetch(new URL(path, base));
  assert.equal(r.status, 200);
  const data = await r.json();
  if (path.endsWith("live")) assert.equal(data.status, "ok");
  else if (path.endsWith("ready")) {
    assert.equal(data.status, "ready");
    assert.equal(typeof data.version, "string");
  } else assert.ok(Array.isArray(data.data));
  console.log("PASS", r.status, path);
}
