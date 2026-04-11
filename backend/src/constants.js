export const EVENT_POINTS = {
  coding: 5,
  idle: -10,
  run: 20,
  error: -5,
  commit: 50,
  focus_gain: 3,
  focus_lost: -8,
  function_complete: 15,
  docs_active: 4,
  camera_presence: 0,
  redeem_reward: 0,
  subscription: 0,
  bits: 0,
};

export const POSITIVE_STREAK_EVENTS = new Set([
  "coding",
  "run",
  "commit",
  "focus_gain",
  "function_complete",
  "docs_active",
]);

export const NEGATIVE_STREAK_EVENTS = new Set([
  "idle",
  "error",
  "focus_lost",
]);

export const REWARDS_CATALOG = [
  {
    id: "neon_cursor",
    name: "Neon Cursor",
    cost: 100,
    type: "cosmetic",
    description: "Cambia el cursor del IDE por uno con estilo neón.",
  },
  {
    id: "victory_sound",
    name: "Victory Sound",
    cost: 150,
    type: "effect",
    description: "Reproduce un sonido al completar funciones o runs.",
  },
  {
    id: "boss_mode_theme",
    name: "Boss Mode Theme",
    cost: 220,
    type: "cosmetic",
    description: "Tema especial para sesiones largas de foco.",
  },
];

export const FALLBACK_MESSAGES = {
  coding: [
    "clean code arc unlocked",
    "chat huele productividad",
    "ese refactor tiene main character energy",
  ],
  idle: [
    "chat detecta silencio sospechoso",
    "streamer afk, repo en pausa",
    "ni una tecla, ni una pista",
  ],
  run: [
    "momento de la verdad",
    "run pressed, destiny decided",
    "si compila, el chat lo celebra",
  ],
  error: [
    "F en el chat",
    "stack trace jumpscare",
    "bug spotted, composure lost",
  ],
  commit: [
    "commit landed, chat approves",
    "git history just got stronger",
    "ese commit merece clip",
  ],
  function_complete: [
    "funcion cerrada, caen bits ficticios",
    "esa funcion salió fina",
    "chat compra el cierre limpio",
  ],
  focus_gain: [
    "el streamer volvió con foco",
    "chat detecta concentración restaurada",
    "mindset locked in",
  ],
  focus_lost: [
    "alt tab energy detected",
    "chat sospecha distracción",
    "la concentración se fue de raid",
  ],
  docs_active: [
    "leer docs también suma elo",
    "chat aprueba documentación en vivo",
    "RTFM arc engaged",
  ],
  camera_presence: [
    "la cámara confirma presencia humana",
    "chat vigila la silla del streamer",
    "presencia detectada, seguimos",
  ],
  redeem_reward: [
    "compra aprobada por el chat",
    "cosmético desbloqueado",
    "la tienda acaba de facturar",
  ],
  subscription: [
    "sub falsa pero emocionalmente real",
    "nuevo sub desbloqueado",
    "chat regala una suscripción simbólica",
  ],
  bits: [
    "bits ficticios cayendo del cielo",
    "donación fake, dopamine real",
    "el chat soltó bits de cartón",
  ],
  unknown: [
    "el chat vio algo raro pero lo acepta",
  ],
};

export const CHAT_AUTHORS = [
  "ByteGoblin",
  "NullPointerNina",
  "StackTraceSam",
  "RefactorRaccoon",
  "ConsoleKnight",
];

export const SUPPORTED_EVENT_TYPES = new Set([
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
]);
