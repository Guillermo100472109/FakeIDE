import { Router } from "express";
import { getStateSnapshot } from "../store/state.js";
import { setSystemEnabled } from "../services/stateService.js";
import { broadcastStateSync, broadcastStreamUpdate } from "../websocket/socketServer.js";

const router = Router();

router.get("/status", (_request, response) => {
  response.json({
    ok: true,
    enabled: getStateSnapshot().enabled,
  });
});

router.post("/toggle", async (request, response) => {
  const enabled = request.body?.enabled;
  if (typeof enabled !== "boolean") {
    return response.status(400).json({
      ok: false,
      error: "Field 'enabled' must be a boolean.",
    });
  }

  const result = await setSystemEnabled(enabled);
  broadcastStateSync(result.state);
  broadcastStreamUpdate({
    score: result.state.score,
    viewers: result.state.viewers,
    streak: result.state.streak,
    delta: 0,
    message: {
      author: "FakeIDE",
      text: enabled ? "Sistema activado" : "Sistema desactivado",
      kind: "system",
      source: "backend",
    },
    alerts: [result.alert],
    event: {
      type: enabled ? "system_enabled" : "system_disabled",
      timestamp: Math.floor(Date.now() / 1000),
      project: null,
      metadata: {
        enabled,
      },
    },
  });

  return response.json({
    ok: true,
    enabled,
    state: result.state,
  });
});

export default router;
