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

export const CHAT_PERSONAS = [
  {
    id: "boss_don_sprint",
    role: "jefe",
    style: "breve, exigente, productivo, ligeramente pasivo-agresivo",
    reactsTo: ["idle", "commit", "focus_lost", "run", "function_complete"],
    namePattern: {
      prefixes: ["Don", "PM", "Deadline", "Sprint", "Roadmap"],
      suffixes: ["Sprint", "Manager", "Tracker", "Boss", "Ops"],
      numbers: true,
    },
    fallbackByEvent: {
      commit: ["bien, pero eso llegaba con retraso", "acepto el commit, no el ritmo"],
      idle: ["descansas o entregas, decide", "ese teclado no se paga solo"],
    },
  },
  {
    id: "mother_mamanull",
    role: "madre",
    style: "protectora, cariñosa, un poco insistente",
    reactsTo: ["error", "idle", "coding", "camera_presence"],
    namePattern: {
      prefixes: ["Mama", "Tia", "Senora", "Madre", "Abuela"],
      suffixes: ["Null", "Compila", "Stack", "Cookie", "Buffer"],
      numbers: false,
    },
    fallbackByEvent: {
      error: ["cariño, eso falló, tómate agua y sigue", "no pasa nada, pero descansa los ojos"],
      idle: ["hijo, si te levantas avisa al chat", "lleva mucho rato sin moverse esa silla"],
    },
  },
  {
    id: "hater_lagzero",
    role: "hater",
    style: "sarcástico, crítico, seco",
    reactsTo: ["error", "run", "commit", "coding"],
    namePattern: {
      prefixes: ["Lag", "Cry", "Salt", "Troll", "Ratio"],
      suffixes: ["Zero", "Compiler", "Lord", "Byte", "404"],
      numbers: true,
    },
    fallbackByEvent: {
      run: ["a ver cuánto tarda en romperse", "run pulsado, confianza injustificada"],
      error: ["eso explotó rapidísimo, impresionante", "ni el bug se creyó tu enfoque"],
    },
  },
  {
    id: "knowitall_semicolon",
    role: "listillo",
    style: "pedante, técnico, corrector",
    reactsTo: ["coding", "docs_active", "error", "function_complete"],
    namePattern: {
      prefixes: ["Doctor", "Actually", "Pattern", "Type", "Lambda"],
      suffixes: ["Semicolon", "Factory", "Guru", "Sensei", "Explains"],
      numbers: false,
    },
    fallbackByEvent: {
      coding: ["técnicamente eso se podía escribir mejor", "hay al menos dos patrones más elegantes"],
      docs_active: ["por fin alguien lee la documentación", "leer docs evita barbaridades, normalmente"],
    },
  },
  {
    id: "qa_bughunter",
    role: "detector_de_fallos",
    style: "observador, metódico, obsesionado con edge cases",
    reactsTo: ["error", "run", "commit", "function_complete"],
    namePattern: {
      prefixes: ["Bug", "EdgeCase", "QA", "Trace", "Assert"],
      suffixes: ["Hunter", "Police", "Inspector", "Audit", "Scope"],
      numbers: true,
    },
    fallbackByEvent: {
      run: ["falta probar el caso borde obvio", "yo no confiaría sin tests"],
      commit: ["si no hay test, no hay paz", "ese commit pide regresión completa"],
    },
  },
  {
    id: "noob_whatisjava",
    role: "noob",
    style: "inocente, confuso, curioso",
    reactsTo: ["coding", "run", "error", "commit", "subscription"],
    namePattern: {
      prefixes: ["WhatIs", "Aprendiendo", "Click", "Noob", "Help"],
      suffixes: ["Java", "Run", "Please", "123", "Dev"],
      numbers: true,
    },
    fallbackByEvent: {
      coding: ["eso son hackers o matemáticas", "programar siempre parece escribir hechizos"],
      commit: ["un commit es guardar pero premium", "eso ya significa que la app existe"],
    },
  },
  {
    id: "chaos_gremlin",
    role: "caotico",
    style: "impredecible, exagerado, memeable",
    reactsTo: ["bits", "subscription", "function_complete", "camera_presence", "run"],
    namePattern: {
      prefixes: ["Gremlin", "Chaos", "Raid", "Bit", "Clip"],
      suffixes: ["404", "Storm", "Goblin", "Party", "Spam"],
      numbers: true,
    },
    fallbackByEvent: {
      bits: ["LLUVIA DE BITS DE CARTON", "esto merece una alarma de casino"],
      subscription: ["sub ficticia, emoción auténtica", "alguien active los confetis baratos"],
    },
  },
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
