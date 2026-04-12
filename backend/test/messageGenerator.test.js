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
      chatProfiles: [],
      chatHistory: [],
    },
  );

  assert.ok(messages.length >= 1);
  messages.forEach((message) => {
    assert.equal(typeof message.author, "string");
    assert.ok(message.author.length > 0);
    assert.equal(typeof message.role, "string");
    assert.equal(typeof message.personaId, "string");
    assert.equal(typeof message.profileId, "string");
    assert.equal(typeof message.text, "string");
    assert.equal(message.kind, "chat");
  });
});

test("generateMessages can reuse persistent users and build replies from chat context", async () => {
  const messages = await generateMessages(
    {
      type: "commit",
      timestamp: 1710000001,
      project: "FakeIDE",
      metadata: {},
    },
    {
      score: 40,
      streak: 5,
      viewers: 14,
      chatProfiles: [
        { id: "boss-1", personaId: "boss_don_sprint", role: "jefe", author: "DonSprint77", firstSeenAt: 1, lastSeenAt: 2, messageCount: 3 },
        { id: "boss-2", personaId: "boss_don_sprint", role: "jefe", author: "PMBoss42", firstSeenAt: 1, lastSeenAt: 2, messageCount: 3 },
        { id: "boss-3", personaId: "boss_don_sprint", role: "jefe", author: "RoadmapOps88", firstSeenAt: 1, lastSeenAt: 2, messageCount: 3 },
        { id: "mother-1", personaId: "mother_mamanull", role: "madre", author: "MamaStack", firstSeenAt: 1, lastSeenAt: 2, messageCount: 3 },
        { id: "mother-2", personaId: "mother_mamanull", role: "madre", author: "TiaNull", firstSeenAt: 1, lastSeenAt: 2, messageCount: 3 },
        { id: "mother-3", personaId: "mother_mamanull", role: "madre", author: "AbuelaCookie", firstSeenAt: 1, lastSeenAt: 2, messageCount: 3 },
        { id: "hater-1", personaId: "hater_lagzero", role: "hater", author: "LagZero22", firstSeenAt: 1, lastSeenAt: 2, messageCount: 3 },
        { id: "hater-2", personaId: "hater_lagzero", role: "hater", author: "SaltLord55", firstSeenAt: 1, lastSeenAt: 2, messageCount: 3 },
        { id: "hater-3", personaId: "hater_lagzero", role: "hater", author: "RatioByte10", firstSeenAt: 1, lastSeenAt: 2, messageCount: 3 },
        { id: "know-1", personaId: "knowitall_semicolon", role: "listillo", author: "TypeSensei", firstSeenAt: 1, lastSeenAt: 2, messageCount: 3 },
        { id: "know-2", personaId: "knowitall_semicolon", role: "listillo", author: "PatternGuru", firstSeenAt: 1, lastSeenAt: 2, messageCount: 3 },
        { id: "know-3", personaId: "knowitall_semicolon", role: "listillo", author: "LambdaFactory", firstSeenAt: 1, lastSeenAt: 2, messageCount: 3 },
        { id: "qa-1", personaId: "qa_bughunter", role: "detector_de_fallos", author: "BugHunter77", firstSeenAt: 1, lastSeenAt: 2, messageCount: 3 },
        { id: "qa-2", personaId: "qa_bughunter", role: "detector_de_fallos", author: "TraceAudit33", firstSeenAt: 1, lastSeenAt: 2, messageCount: 3 },
        { id: "qa-3", personaId: "qa_bughunter", role: "detector_de_fallos", author: "AssertScope12", firstSeenAt: 1, lastSeenAt: 2, messageCount: 3 },
        { id: "noob-1", personaId: "noob_whatisjava", role: "noob", author: "WhatIsJava12", firstSeenAt: 1, lastSeenAt: 2, messageCount: 3 },
        { id: "noob-2", personaId: "noob_whatisjava", role: "noob", author: "NoobPlease44", firstSeenAt: 1, lastSeenAt: 2, messageCount: 3 },
        { id: "noob-3", personaId: "noob_whatisjava", role: "noob", author: "AprendiendoRun19", firstSeenAt: 1, lastSeenAt: 2, messageCount: 3 },
        { id: "chaos-1", personaId: "chaos_gremlin", role: "caotico", author: "Gremlin404", firstSeenAt: 1, lastSeenAt: 2, messageCount: 3 },
        { id: "chaos-2", personaId: "chaos_gremlin", role: "caotico", author: "ChaosParty55", firstSeenAt: 1, lastSeenAt: 2, messageCount: 3 },
        { id: "chaos-3", personaId: "chaos_gremlin", role: "caotico", author: "BitStorm99", firstSeenAt: 1, lastSeenAt: 2, messageCount: 3 },
      ],
      chatHistory: [
        {
          id: "msg-prev",
          author: "ByteGoblin",
          role: "viewer",
          text: "yo aquí veo deuda técnica seria",
          timestamp: 3,
        },
      ],
    },
  );

  const knownAuthors = new Set([
    "DonSprint77", "PMBoss42", "RoadmapOps88",
    "MamaStack", "TiaNull", "AbuelaCookie",
    "LagZero22", "SaltLord55", "RatioByte10",
    "TypeSensei", "PatternGuru", "LambdaFactory",
    "BugHunter77", "TraceAudit33", "AssertScope12",
    "WhatIsJava12", "NoobPlease44", "AprendiendoRun19",
    "Gremlin404", "ChaosParty55", "BitStorm99",
  ]);
  assert.ok(messages.every((message) => knownAuthors.has(message.author)));
  messages.forEach((message) => {
    if (message.replyTo) {
      assert.equal(typeof message.replyTo.author, "string");
      assert.equal(typeof message.replyTo.text, "string");
    }
  });
});
