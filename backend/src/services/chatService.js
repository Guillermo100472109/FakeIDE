import { randomUUID } from "node:crypto";
import { getStateSnapshot, recordChatMessage, upsertChatProfiles } from "../store/state.js";
import { persistState } from "./persistenceService.js";

function sanitizeViewerHandle(author) {
  return author
    .normalize("NFKD")
    .replace(/[^\w\s-]/g, "")
    .trim()
    .replace(/\s+/g, "_")
    .toLowerCase()
    .slice(0, 30);
}

function createReplyReference(replyToMessageId, state) {
  if (!replyToMessageId) {
    return null;
  }

  const target = state.chatHistory.find((message) => message.id === replyToMessageId);
  if (!target) {
    return null;
  }

  return {
    id: target.id,
    author: target.author,
    text: target.text,
  };
}

export async function publishViewerMessage({ author, text, replyToMessageId = null }) {
  const state = getStateSnapshot();
  const timestamp = Date.now();
  const profileId = `viewer:${sanitizeViewerHandle(author) || randomUUID()}`;
  const replyTo = createReplyReference(replyToMessageId, state);
  const message = {
    id: randomUUID(),
    author,
    role: "viewer",
    personaId: "viewer",
    profileId,
    text,
    kind: "chat",
    source: "viewer",
    timestamp,
    replyTo,
  };

  upsertChatProfiles({
    id: profileId,
    author,
    role: "viewer",
    personaId: "viewer",
    source: "viewer",
    firstSeenAt: state.chatProfiles.find((profile) => profile.id === profileId)?.firstSeenAt ?? timestamp,
    lastSeenAt: timestamp,
    messageCount: (state.chatProfiles.find((profile) => profile.id === profileId)?.messageCount ?? 0) + 1,
  });
  recordChatMessage(message);
  await persistState();

  return { message };
}
