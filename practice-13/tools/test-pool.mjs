import { createPool } from "../src/db.js";
export function testPool() {
  const value = process.env.DATABASE_URL;
  if (!value || !new URL(value).pathname.endsWith("_test"))
    throw Error("Set DATABASE_URL for a dedicated database ending in _test");
  return createPool(value);
}
