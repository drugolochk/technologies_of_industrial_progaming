import { test } from "node:test";
import assert from "node:assert/strict";
import { once } from "node:events";
import { createApp } from "../../src/app.js";
test("variant 6: malformed and empty JSON return a JSON 400 before writing", async () => {
  let writes = 0;
  const store = {
    createTask() {
      writes++;
    },
    getTask: async () => ({ id: 4 }),
    listCategories: async () => [],
  };
  const server = createApp({ store }).listen(0, "127.0.0.1");
  try {
    await once(server, "listening");
    for (const [method, path] of [
      ["POST", ""],
      ["PATCH", "/4"],
    ])
      for (const body of ["{", ""]) {
        const res = await fetch("http://127.0.0.1:" + server.address().port + "/api/tasks" + path, {
          method,
          headers: { "Content-Type": "application/json" },
          body,
        });
        assert.equal(res.status, 400);
        assert.match(res.headers.get("content-type"), /application\/json/);
        assert.equal((await res.json()).error.code, "INVALID_JSON");
      }
    assert.equal(writes, 0);
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
});
