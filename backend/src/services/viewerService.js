export function simulateViewerCount(currentViewers, eventType) {
  const deltaByEvent = {
    coding: 1,
    run: 3,
    error: -1,
    idle:  -2,
    commit: 4,
    function_complete: 2,
    focus_gain: 1,
    focus_lost: -2,
    docs_active: 1,
    camera_presence: 1,
    subscription: 5,
    bits: 2,
  };

  const randomDrift = Math.floor(Math.random() * 3) - 1;
  const baseDelta = deltaByEvent[eventType] ?? 0;
  return Math.max(1, currentViewers + baseDelta + randomDrift);
}
