import { readFile } from "node:fs/promises";
import { testPool } from "./test-pool.mjs";
const pool = testPool();
try {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const { rows } = await client.query("SELECT to_regclass('public.tasks') AS tasks");
    if (!rows[0].tasks)
      for (const name of ["01_schema.sql", "02_seed.sql"])
        await client.query(await readFile(new URL("../sql/" + name, import.meta.url), "utf8"));
    await client.query("COMMIT");
    console.log("Test schema ready");
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
} finally {
  await pool.end();
}
