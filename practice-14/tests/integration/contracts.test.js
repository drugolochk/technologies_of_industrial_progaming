import { test } from "node:test";
import assert from "node:assert/strict";
import { once } from "node:events";
import { createApp } from "../../src/app.js";
async function withApi(store, run) {
  const server = createApp({ store }).listen(0, "127.0.0.1");
  try {
    await once(server, "listening");
    await run("http://127.0.0.1:" + server.address().port + "/api/tasks");
  } finally {
    await new Promise((resolve) => server.close(resolve));
  }
}
test("method discovery and CORS", () =>
  withApi({}, async (url) => {
    const wrong = await fetch(url, { method: "PUT" });
    assert.equal(wrong.status, 405);
    assert.match(wrong.headers.get("allow"), /POST/);
    const options = await fetch(url, { method: "OPTIONS" });
    assert.equal(options.status, 204);
    assert.equal(await options.text(), "");
    assert.equal(options.headers.get("access-control-allow-origin"), "*");
  }));
test("invalid category and extra field cause no write", async () => {
  let writes = 0;
  await withApi(
    {
      listCategories: async () => [{ id: 1 }],
      createTask() {
        writes++;
      },
    },
    async (url) => {
      for (const extra of [{ unknown: 0 }, { categoryId: 2 }]) {
        const r = await fetch(url, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ title: "T", priority: "low", categoryId: 1, ...extra }),
        });
        assert.equal(r.status, 400);
        assert.equal((await r.json()).error.code, "VALIDATION_ERROR");
      }
    },
  );
  assert.equal(writes, 0);
});
test("database errors have safe public codes", async () => {
  for (const [code, status, expected] of [
    ["23503", 400, "VALIDATION_ERROR"],
    ["08006", 503, "DATABASE_UNAVAILABLE"],
  ])
    await withApi(
      {
        listTasks() {
          throw Object.assign(Error("database detail"), { code });
        },
      },
      async (url) => {
        const r = await fetch(url);
        assert.equal(r.status, status);
        const body = await r.text();
        assert.equal(JSON.parse(body).error.code, expected);
        assert.ok(!body.includes(code) && !body.includes("database detail"));
      },
    );
});
test("task removed between load and update returns 404", () =>
  withApi(
    {
      getTask: async () => ({ id: 4 }),
      listCategories: async () => [],
      updateTask: async () => null,
    },
    async (url) => {
      const r = await fetch(url + "/4", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: '{"completed":false}',
      });
      assert.equal(r.status, 404);
      assert.equal((await r.json()).error.code, "TASK_NOT_FOUND");
    },
  ));
