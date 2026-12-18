import { test } from "node:test";
import assert from "node:assert/strict";
import { createStore } from "../src/store.js";
test("ping reports false when the database reply is empty", async () => {
  assert.equal(await createStore({ query: async () => ({ rows: [] }) }).ping(), false);
});
