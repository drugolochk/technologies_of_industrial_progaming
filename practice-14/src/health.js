import { Router } from "express";
export function createHealthRouter({ store, releaseVersion, getReady }) {
  const router = Router();
  router.get("/live", (_req, res) => res.json({ status: "ok" }));
  router.get("/ready", async (_req, res) => {
    let ready = false;
    try {
      ready = (!getReady || getReady()) && (await store.ping());
    } catch {
      ready = false;
    }
    res
      .status(ready ? 200 : 503)
      .json({ status: ready ? "ready" : "not_ready", version: releaseVersion });
  });
  return router;
}
