import { randomUUID } from "node:crypto";

function createAlertBase(kind, text, metadata = {}) {
  return {
    id: randomUUID(),
    kind,
    text,
    timestamp: Date.now(),
    metadata,
  };
}

export function deriveAlertsForEvent(event) {
  switch (event.type) {
    case "commit":
      return [
        createAlertBase("subscription", "Nueva suscripción ficticia por hacer commit", {
          tier: "Tier 1",
        }),
      ];
    case "function_complete":
      return [
        createAlertBase("bits", "El chat dona 100 bits falsos por cerrar una función", {
          amount: 100,
        }),
      ];
    case "error":
      return [
        createAlertBase("warning", "El chat detectó un error en directo", {}),
      ];
    case "subscription":
      return [
        createAlertBase("subscription", "Suscripción registrada", event.metadata ?? {}),
      ];
    case "bits":
      return [
        createAlertBase("bits", "Bits registrados", event.metadata ?? {}),
      ];
    default:
      return [];
  }
}
