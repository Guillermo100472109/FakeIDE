import { EVENT_POINTS } from "../constants.js";

export function getPointsForEvent(type, metadata = {}) {
  if (type === "camera_presence") {
    if (metadata.present === false) {
      return -12;
    }

    if (metadata.present === true && metadata.eyesOnScreen === true) {
      return 6;
    }

    return 0;
  }

  return EVENT_POINTS[type] ?? 0;
}

export function computeNextScore(currentScore, type, metadata = {}) {
  return Math.max(0, currentScore + getPointsForEvent(type, metadata));
}
