import assert from "node:assert/strict";
import { test } from "node:test";
import { once } from "node:events";
import { testPool } from "../../tools/test-pool.mjs";
import { createStore } from "../../src/store.js";
import { createApp } from "../../src/app.js";
test("HTTP CRUD and PostgreSQL rows agree", async () => {
  const pool = testPool(),
    store = createStore(pool);
  let server;
  try {
    assert.equal(await store.ping(), true);
    await store.reset();
    server = createApp({ store }).listen(0, "127.0.0.1");
    await once(server, "listening");
    const url = "http://127.0.0.1:" + server.address().port + "/api/tasks";
    const request = (target, method, data) =>
      fetch(target, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
    const created = await request(url, "POST", {
      title: "KR5 %_ integration",
      priority: "low",
      categoryId: 1,
    });
    assert.equal(created.status, 201);
    const {
      data: { id },
    } = await created.json();
    const select = () => pool.query("SELECT title, completed FROM public.tasks WHERE id=$1", [id]);
    assert.deepEqual((await select()).rows, [{ title: "KR5 %_ integration", completed: false }]);
    assert.equal((await (await fetch(url + "/" + id)).json()).data.id, id);
    assert.deepEqual(
      (await (await fetch(url + "?q=%25_&completed=false")).json()).data.map((t) => t.id),
      [id],
    );
    assert.equal((await request(url + "/" + id, "PATCH", { completed: true })).status, 200);
    assert.equal((await select()).rows[0].completed, true);
    assert.equal((await request(url + "/" + id, "DELETE")).status, 204);
    assert.equal((await select()).rowCount, 0);
  } finally {
    try {
      if (server) await new Promise((resolve) => server.close(resolve));
      await store.reset();
    } finally {
      await pool.end();
    }
  }
});
