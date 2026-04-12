import test from "node:test";
import assert from "node:assert/strict";
import {
  addRewardToInventory,
  createDefaultState,
  getStateSnapshot,
  recordAlert,
  recordChatMessage,
  recordEvent,
  replaceState,
  upsertChatProfiles,
  updateState,
} from "../src/store/state.js";

test("createDefaultState exposes the expected backend shape", () => {
  const state = createDefaultState();

  assert.deepEqual(Object.keys(state).sort(), [
    "alertHistory",
    "chatHistory",
    "chatProfiles",
    "enabled",
    "eventHistory",
    "inventory",
    "lastEventAt",
    "lastEventType",
    "score",
    "streak",
    "totalEvents",
    "viewers",
  ]);
  assert.equal(state.enabled, true);
  assert.equal(state.score, 0);
});

test("state store records event, chat and reward history", () => {
  replaceState(createDefaultState());
  updateState({ score: 42, streak: 3 });
  recordEvent({ id: "evt-1", type: "coding", timestamp: 1, metadata: {}, delta: 5 });
  recordChatMessage({ id: "msg-1", author: "ByteGoblin", text: "hello", kind: "chat" });
  upsertChatProfiles({ id: "profile-1", author: "ByteGoblin", role: "viewer", messageCount: 1 });
  recordAlert({ id: "alert-1", kind: "system", text: "enabled", timestamp: 1 });
  addRewardToInventory({ id: "neon_cursor", name: "Neon Cursor" });

  const snapshot = getStateSnapshot();
  assert.equal(snapshot.score, 42);
  assert.equal(snapshot.streak, 3);
  assert.equal(snapshot.eventHistory.length, 1);
  assert.equal(snapshot.chatHistory.length, 1);
  assert.equal(snapshot.chatProfiles.length, 1);
  assert.equal(snapshot.alertHistory.length, 1);
  assert.equal(snapshot.inventory.length, 1);
});
