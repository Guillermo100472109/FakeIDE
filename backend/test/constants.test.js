import test from "node:test";
import assert from "node:assert/strict";
import { REWARDS_CATALOG, SUPPORTED_EVENT_TYPES } from "../src/constants.js";

test("supported event types cover plugin and camera sources", () => {
  [
    "coding",
    "idle",
    "run",
    "error",
    "commit",
    "focus_gain",
    "focus_lost",
    "function_complete",
    "docs_active",
    "camera_presence",
    "subscription",
    "bits",
  ].forEach((eventType) => {
    assert.equal(SUPPORTED_EVENT_TYPES.has(eventType), true);
  });
});

test("rewards catalog contains redeemable items with valid cost", () => {
  assert.ok(REWARDS_CATALOG.length >= 3);
  REWARDS_CATALOG.forEach((reward) => {
    assert.equal(typeof reward.id, "string");
    assert.equal(typeof reward.name, "string");
    assert.equal(typeof reward.cost, "number");
    assert.ok(reward.cost > 0);
  });
});
