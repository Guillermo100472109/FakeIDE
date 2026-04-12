export function createDefaultState() {
  return {
    score: 0,
    viewers: 7,
    streak: 0,
    totalEvents: 0,
    eventHistory: [],
    inventory: [],
    chatProfiles: [],
    chatHistory: [],
    alertHistory: [],
    lastEventAt: null,
    lastEventType: null,
    enabled: true,
  };
}

const state = createDefaultState();

function cloneValue(value) {
  return JSON.parse(JSON.stringify(value));
}

export function replaceState(nextState) {
  Object.keys(state).forEach((key) => {
    delete state[key];
  });
  Object.assign(state, createDefaultState(), cloneValue(nextState));
  return getStateSnapshot();
}

function trimHistory(items, maxSize) {
  return items.slice(-maxSize);
}

export function recordChatMessage(message) {
  state.chatHistory = trimHistory([...state.chatHistory, cloneValue(message)], 50);
  return getStateSnapshot();
}

export function upsertChatProfiles(profiles) {
  const incomingProfiles = Array.isArray(profiles) ? profiles : [profiles];
  const byId = new Map(state.chatProfiles.map((profile) => [profile.id, cloneValue(profile)]));

  incomingProfiles.filter(Boolean).forEach((profile) => {
    const current = byId.get(profile.id) ?? {};
    byId.set(profile.id, {
      ...current,
      ...cloneValue(profile),
    });
  });

  state.chatProfiles = trimHistory(
    [...byId.values()].sort((left, right) => (left.lastSeenAt ?? 0) - (right.lastSeenAt ?? 0)),
    80,
  );
  return getStateSnapshot();
}

export function recordAlert(alert) {
  state.alertHistory = trimHistory([...state.alertHistory, cloneValue(alert)], 30);
  return getStateSnapshot();
}

export function addRewardToInventory(reward) {
  state.inventory = trimHistory([...state.inventory, cloneValue(reward)], 50);
  return getStateSnapshot();
}

export function recordEvent(event) {
  state.eventHistory = trimHistory([...state.eventHistory, cloneValue(event)], 100);
  return getStateSnapshot();
}

export function getStateSnapshot() {
  return cloneValue(state);
}

export function updateState(patch) {
  Object.assign(state, cloneValue(patch));
  return getStateSnapshot();
}
