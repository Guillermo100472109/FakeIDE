import { randomUUID } from "node:crypto";
import { getStateSnapshot, recordAlert, updateState } from "../store/state.js";
import { persistState } from "./persistenceService.js";

export async function setSystemEnabled(enabled) {
  updateState({ enabled });

  const alert = {
    id: randomUUID(),
    kind: "system",
    text: enabled ? "FakeIDE activado" : "FakeIDE desactivado",
    timestamp: Date.now(),
    metadata: {
      enabled,
    },
  };

  recordAlert(alert);
  await persistState();

  return {
    state: getStateSnapshot(),
    alert,
  };
}
