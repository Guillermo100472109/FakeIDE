import { randomUUID } from "node:crypto";
import { NEGATIVE_STREAK_EVENTS, POSITIVE_STREAK_EVENTS } from "../constants.js";
import {
  addRewardToInventory,
  getStateSnapshot,
  recordAlert,
  recordChatMessage,
  recordEvent,
  updateState,
  upsertChatProfiles,
} from "../store/state.js";
import { persistState } from "./persistenceService.js";
import { deriveAlertsForEvent } from "./alertService.js";
import { generateMessages } from "./messageGenerator.js";
import { computeNextScore, getPointsForEvent } from "./scoringService.js";
import { simulateViewerCount } from "./viewerService.js";

function computeNextStreak(currentStreak, event) {
  if (event.type === "camera_presence") {
    if (event.metadata?.present === true && event.metadata?.eyesOnScreen === true) {
      return currentStreak + 1;
    }

    if (event.metadata?.present === false) {
      return 0;
    }
  }

  if (POSITIVE_STREAK_EVENTS.has(event.type)) {
    return currentStreak + 1;
  }

  if (NEGATIVE_STREAK_EVENTS.has(event.type)) {
    return 0;
  }

  return currentStreak;
}

export async function processEvent(event) {
  const currentState = getStateSnapshot();
  if (!currentState.enabled) {
    const systemMessage = {
      author: "FakeIDE",
      role: "system",
      personaId: "fakeide_system",
      text: "Sistema apagado, evento ignorado",
      kind: "system",
      source: "backend",
    };

    return {
      ignored: true,
      reason: "system_disabled",
      score: currentState.score,
      viewers: currentState.viewers,
      streak: currentState.streak,
      delta: 0,
      message: systemMessage,
      messages: [systemMessage],
      alerts: [],
      event: {
        type: event.type,
        timestamp: event.timestamp,
        project: event.project ?? null,
        metadata: event.metadata ?? {},
      },
    };
  }

  const delta = getPointsForEvent(event.type, event.metadata);
  const score = computeNextScore(currentState.score, event.type, event.metadata);
  const viewers = simulateViewerCount(currentState.viewers, event.type);
  const streak = computeNextStreak(currentState.streak, event);
  const messages = await generateMessages(event, currentState);
  const message = messages[0];
  const alerts = deriveAlertsForEvent(event);

  updateState({
    score,
    viewers,
    streak,
    totalEvents: currentState.totalEvents + 1,
    lastEventAt: event.timestamp,
    lastEventType: event.type,
  });
  recordEvent({
    id: randomUUID(),
    type: event.type,
    timestamp: event.timestamp,
    project: event.project ?? null,
    metadata: event.metadata ?? {},
    delta,
  });
  const now = Date.now();
  messages.forEach((chatMessage) => {
    recordChatMessage({
      ...chatMessage,
      id: randomUUID(),
      timestamp: now,
    });
  });
  const profileStats = new Map();
  messages
    .filter((chatMessage) => chatMessage.profileId)
    .forEach((chatMessage) => {
      const previous = profileStats.get(chatMessage.profileId) ?? 0;
      profileStats.set(chatMessage.profileId, previous + 1);
    });
  upsertChatProfiles(
    [...profileStats.entries()].map(([profileId, messageCount]) => ({
      id: profileId,
      author: messages.find((chatMessage) => chatMessage.profileId === profileId)?.author,
      role: messages.find((chatMessage) => chatMessage.profileId === profileId)?.role,
      personaId: messages.find((chatMessage) => chatMessage.profileId === profileId)?.personaId,
      source: messages.find((chatMessage) => chatMessage.profileId === profileId)?.source,
      firstSeenAt: messages.find((chatMessage) => chatMessage.profileId === profileId)?.profileFirstSeenAt ?? now,
      lastSeenAt: now,
      messageCount: (currentState.chatProfiles.find((profile) => profile.id === profileId)?.messageCount ?? 0) + messageCount,
    })),
  );
  alerts.forEach((alert) => {
    recordAlert(alert);
  });
  await persistState();

  return {
    score,
    viewers,
    streak,
    delta,
    message,
    messages,
    alerts,
    event: {
      type: event.type,
      timestamp: event.timestamp,
      project: event.project ?? null,
      metadata: event.metadata ?? {},
    },
  };
}

export async function redeemReward(reward) {
  const currentState = getStateSnapshot();
  if (!currentState.enabled) {
    return {
      ignored: true,
      reason: "system_disabled",
      score: currentState.score,
      reward: null,
      alert: null,
    };
  }

  const nextScore = Math.max(0, currentState.score - reward.cost);

  updateState({
    score: nextScore,
  });
  recordEvent({
    id: randomUUID(),
    type: "redeem_reward",
    timestamp: Math.floor(Date.now() / 1000),
    project: null,
    metadata: {
      rewardId: reward.id,
      rewardName: reward.name,
      cost: reward.cost,
    },
    delta: -reward.cost,
  });
  addRewardToInventory({
    ...reward,
    purchasedAt: Date.now(),
  });
  const alert = {
    id: randomUUID(),
    kind: "reward",
    text: `Canjeado: ${reward.name}`,
    timestamp: Date.now(),
    metadata: {
      rewardId: reward.id,
      cost: reward.cost,
    },
  };
  recordAlert(alert);
  await persistState();

  return {
    score: nextScore,
    reward: {
      ...reward,
      purchasedAt: alert.timestamp,
    },
    alert,
  };
}
