import { Router } from "express";
import { getStateSnapshot } from "../store/state.js";

const router = Router();

function parsePositiveInt(value, fallback) {
  const parsed = Number.parseInt(value ?? `${fallback}`, 10);
  if (Number.isNaN(parsed) || parsed <= 0) {
    return fallback;
  }

  return parsed;
}

router.get("/events", (request, response) => {
  const limit = parsePositiveInt(request.query.limit, 20);
  const state = getStateSnapshot();

  response.json({
    ok: true,
    events: state.eventHistory.slice(-limit),
  });
});

router.get("/chat", (request, response) => {
  const limit = parsePositiveInt(request.query.limit, 20);
  const state = getStateSnapshot();

  response.json({
    ok: true,
    messages: state.chatHistory.slice(-limit),
  });
});

router.get("/alerts", (request, response) => {
  const limit = parsePositiveInt(request.query.limit, 20);
  const state = getStateSnapshot();

  response.json({
    ok: true,
    alerts: state.alertHistory.slice(-limit),
  });
});

export default router;
