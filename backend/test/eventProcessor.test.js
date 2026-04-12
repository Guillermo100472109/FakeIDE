import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { config } from "../src/config.js";
import { redeemReward } from "../src/services/eventProcessor.js";
import { createDefaultState, getStateSnapshot, replaceState } from "../src/store/state.js";

test("redeemReward never leaves score below zero", async () => {
  const originalDataFile = config.dataFile;
  config.dataFile = path.join(os.tmpdir(), `fakeide-event-processor-test-${Date.now()}.json`);

  try {
    replaceState({
      ...createDefaultState(),
      score: 5,
    });

    const result = await redeemReward({
      id: "reward-test",
      name: "Reward test",
      cost: 10,
    });

    assert.equal(result.score, 0);
    assert.equal(getStateSnapshot().score, 0);
  } finally {
    await fs.unlink(config.dataFile).catch(() => {});
    config.dataFile = originalDataFile;
  }
});
