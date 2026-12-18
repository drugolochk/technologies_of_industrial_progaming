import { readFile } from "node:fs/promises";
import assert from "node:assert/strict";
for (const file of [
  "README.md",
  "CHANGELOG.md",
  "docs/OPERATIONS.md",
  "docs/DEMO.md",
  "Dockerfile",
  "compose.yaml",
  ".env.example",
  "../.github/workflows/quality.yml",
]) {
  const text = await readFile(file, "utf8");
  assert.ok(text.trim().length > 40, file);
  if (file.endsWith(".md")) assert.doesNotMatch(text, /_заполнить_|TODO PR14/);
  console.log("OK", file);
}
const pkg = JSON.parse(await readFile("package.json", "utf8"));
assert.match(pkg.version, /^\d+\.\d+\.\d+$/);
