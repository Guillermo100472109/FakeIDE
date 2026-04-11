import { Router } from "express";
import { REWARDS_CATALOG } from "../constants.js";
import { redeemReward } from "../services/eventProcessor.js";
import { getStateSnapshot } from "../store/state.js";
import { broadcastStateSync, broadcastStreamUpdate } from "../websocket/socketServer.js";

const router = Router();

router.get("/", (_request, response) => {
  response.json({
    ok: true,
    rewards: REWARDS_CATALOG,
  });
});

router.post("/redeem", async (request, response) => {
  const rewardId = request.body?.rewardId;
  if (typeof rewardId !== "string") {
    return response.status(400).json({
      ok: false,
      error: "Field 'rewardId' must be a string.",
    });
  }

  const reward = REWARDS_CATALOG.find((item) => item.id === rewardId);
  if (!reward) {
    return response.status(404).json({
      ok: false,
      error: "Reward not found.",
    });
  }

  const state = getStateSnapshot();
  const alreadyOwned = state.inventory.some((item) => item.id === reward.id);
  if (alreadyOwned) {
    return response.status(409).json({
      ok: false,
      error: "Reward already redeemed.",
    });
  }

  if (state.score < reward.cost) {
    return response.status(409).json({
      ok: false,
      error: "Not enough score to redeem this reward.",
    });
  }

  const result = await redeemReward(reward);
  const nextState = getStateSnapshot();
  broadcastStateSync(nextState);
  broadcastStreamUpdate({
    score: nextState.score,
    viewers: nextState.viewers,
    streak: nextState.streak,
    delta: -reward.cost,
    message: {
      author: "FakeIDE Shop",
      text: `Canjeado ${reward.name}`,
      kind: "system",
      source: "backend",
    },
    alerts: [result.alert],
    event: {
      type: "redeem_reward",
      timestamp: Math.floor(Date.now() / 1000),
      project: null,
      metadata: {
        rewardId: reward.id,
      },
    },
  });

  return response.status(200).json({
    ok: true,
    result,
    state: nextState,
  });
});

export default router;
