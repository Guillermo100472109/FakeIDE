import { Router } from "express";
import { publishViewerMessage } from "../services/chatService.js";
import { getStateSnapshot } from "../store/state.js";
import { broadcastStateSync, broadcastStreamUpdate } from "../websocket/socketServer.js";

const router = Router();

function validateMessagePayload(payload, state) {
  if (!payload || typeof payload !== "object") {
    return "Body must be a JSON object.";
  }

  if (typeof payload.author !== "string" || payload.author.trim().length < 2) {
    return "Field 'author' must be a string with at least 2 characters.";
  }

  if (typeof payload.text !== "string" || payload.text.trim().length < 1) {
    return "Field 'text' must be a non-empty string.";
  }

  if (payload.replyToMessageId !== undefined && typeof payload.replyToMessageId !== "string") {
    return "Field 'replyToMessageId' must be a string.";
  }

  if (payload.replyToMessageId) {
    const exists = state.chatHistory.some((message) => message.id === payload.replyToMessageId);
    if (!exists) {
      return "Field 'replyToMessageId' must reference an existing chat message.";
    }
  }

  return null;
}

router.post("/messages", async (request, response) => {
  const state = getStateSnapshot();
  const error = validateMessagePayload(request.body, state);
  if (error) {
    return response.status(400).json({ ok: false, error });
  }

  const result = await publishViewerMessage({
    author: request.body.author.trim(),
    text: request.body.text.trim(),
    replyToMessageId: request.body.replyToMessageId?.trim() || null,
  });

  broadcastStreamUpdate({
    score: state.score,
    viewers: state.viewers,
    streak: state.streak,
    delta: 0,
    message: result.message,
    messages: [result.message],
    alerts: [],
    event: null,
  });
  broadcastStateSync(getStateSnapshot());

  return response.status(201).json({
    ok: true,
    message: result.message,
  });
});

export default router;
