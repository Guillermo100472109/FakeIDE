import test from "node:test";
import assert from "node:assert/strict";
import { computeNextScore, getPointsForEvent } from "../src/services/scoringService.js";

test("getPointsForEvent returns base score for standard events", () => {
  assert.equal(getPointsForEvent("coding"), 5);
  assert.equal(getPointsForEvent("run"), 20);
  assert.equal(getPointsForEvent("error"), -5);
});

test("camera presence scoring reacts to presence metadata", () => {
  assert.equal(getPointsForEvent("camera_presence", { present: true, eyesOnScreen: true }), 6);
  assert.equal(getPointsForEvent("camera_presence", { present: false, eyesOnScreen: false }), -12);
  assert.equal(getPointsForEvent("camera_presence", { present: true, eyesOnScreen: false }), 0);
});

test("computeNextScore applies event delta", () => {
  assert.equal(computeNextScore(10, "coding"), 15);
  assert.equal(computeNextScore(10, "idle"), 0);
  assert.equal(
    computeNextScore(10, "camera_presence", { present: true, eyesOnScreen: true }),
    16,
  );
  assert.equal(computeNextScore(3, "idle"), 0);
  assert.equal(
    computeNextScore(5, "camera_presence", { present: false, eyesOnScreen: false }),
    0,
  );
});
