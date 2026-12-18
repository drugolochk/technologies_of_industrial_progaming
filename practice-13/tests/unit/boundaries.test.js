import { test } from "node:test";
import assert from "node:assert/strict";
import { loadConfig } from "../../src/config.js";
import { validateTaskInput } from "../../src/task-validation.js";
const env = { DATABASE_URL: "postgresql://localhost/test" };
test("configuration boundaries and reset flag", () => {
  for (const port of ["1024", "65535"])
    assert.equal(loadConfig({ ...env, API_PORT: port }).port, Number(port));
  for (const port of ["1", "65536", "abc"])
    assert.throws(() => loadConfig({ ...env, API_PORT: port }), /API_PORT/);
  for (const url of [undefined, "  "])
    assert.throws(() => loadConfig({ DATABASE_URL: url }), /DATABASE_URL/);
  for (const flag of ["1", "yes", "TRUE"])
    assert.throws(() => loadConfig({ ...env, ENABLE_DEBUG_RESET: flag }), /ENABLE_DEBUG_RESET/);
});
test("JSON object, title and field boundaries", () => {
  const value = { title: "T", priority: "low", categoryId: 1 },
    categoryIds = new Set([1]);
  const validate = (v, partial = false) => validateTaskInput(v, { categoryIds, partial });
  for (const v of [
    null,
    [],
    "s",
    1,
    {},
    { ...value, x: 1 },
    { ...value, title: " " },
    { ...value, title: "x".repeat(101) },
    { ...value, priority: "urgent" },
    { ...value, categoryId: 2 },
  ])
    assert.throws(() => validate(v), { code: "VALIDATION_ERROR", status: 400 });
  for (const v of [{}, { completed: "false" }, { categoryId: 0 }])
    assert.throws(() => validate(v, true), { code: "VALIDATION_ERROR" });
  assert.equal(validate({ ...value, title: "x".repeat(100) }).title.length, 100);
  assert.equal(validate({ completed: false }, true).completed, false);
});
