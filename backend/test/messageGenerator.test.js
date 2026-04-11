import test from "node:test";
import assert from "node:assert/strict";
import { generateMessages } from "../src/services/messageGenerator.js";

test("generateMessages returns persona-based messages with role metadata", async () => {
  const messages = await generateMessages(
    {
      type: "error",
      timestamp: 1710000000,
      project: "FakeIDE",
      metadata: { message: "NullPointerException" },
    },
    {
      score: 10,
      streak: 2,
      viewers: 7,
    },
  );

  assert.ok(messages.length >= 1);
  messages.forEach((message) => {
    assert.equal(typeof message.author, "string");
    assert.ok(message.author.length > 0);
    assert.equal(typeof message.role, "string");
    assert.equal(typeof message.personaId, "string");
    assert.equal(typeof message.text, "string");
    assert.equal(message.kind, "chat");
  });
});
