import { Router } from "express";
import { SUPPORTED_EVENT_TYPES } from "../constants.js";
import { processEvent } from "../services/eventProcessor.js";
import { getStateSnapshot } from "../store/state.js";
import { broadcastStateSync, broadcastStreamUpdate } from "../websocket/socketServer.js";

const router = Router();

function validateEventPayload(payload) {
  if (!payload || typeof payload !== "object") {
    return "Body must be a JSON object.";
  }

  if (!SUPPORTED_EVENT_TYPES.has(payload.type)) {
    return "Field 'type' is not supported.";
  }

  if (typeof payload.timestamp !== "number") {
    return "Field 'timestamp' must be a number.";
  }

  if (payload.project !== undefined && typeof payload.project !== "string") {
    return "Field 'project' must be a string.";
  }

  if (payload.metadata !== undefined && (typeof payload.metadata !== "object" || payload.metadata === null || Array.isArray(payload.metadata))) {
    return "Field 'metadata' must be an object.";
  }

  return null;
}

router.post("/", async (request, response) => {
  const error = validateEventPayload(request.body);
  if (error) {
    return response.status(400).json({ ok: false, error });
  }

  const update = await processEvent(request.body);
  broadcastStreamUpdate(update);
  broadcastStateSync(getStateSnapshot());

  return response.status(202).json({
    ok: true,
    accepted: true,
    update,
  });
});

router.get("/", (_request, response) => {
  response.status(405).json({
    ok: false,
    error: "Use POST /event to submit IDE or camera events.",
  });
});

export default router;
