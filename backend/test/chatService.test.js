import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { publishViewerMessage } from "../src/services/chatService.js";
import { config } from "../src/config.js";
import { createDefaultState, getStateSnapshot, replaceState } from "../src/store/state.js";

test("publishViewerMessage persists viewer identity and reply metadata", async () => {
  const originalDataFile = config.dataFile;
  config.dataFile = path.join(os.tmpdir(), `fakeide-chat-test-${Date.now()}.json`);
  try {
    replaceState(createDefaultState());
    replaceState({
      ...createDefaultState(),
      chatHistory: [
        {
          id: "msg-seed",
          author: "ByteGoblin",
          role: "viewer",
          text: "hola chat",
          timestamp: 1,
        },
      ],
    });

    const result = await publishViewerMessage({
      author: "Ana Dev",
      text: "te respondo por aquí",
      replyToMessageId: "msg-seed",
    });

    const state = getStateSnapshot();
    assert.equal(result.message.author, "Ana Dev");
    assert.equal(result.message.replyTo?.author, "ByteGoblin");
    assert.equal(state.chatHistory.at(-1)?.author, "Ana Dev");
    assert.equal(state.chatProfiles[0]?.id, "viewer:ana_dev");
  } finally {
    await fs.unlink(config.dataFile).catch(() => {});
    config.dataFile = originalDataFile;
  }
});
