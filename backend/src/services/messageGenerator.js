import { randomUUID } from "node:crypto";
import OpenAI from "openai";
import { CHAT_PERSONAS, FALLBACK_MESSAGES } from "../constants.js";
import { config } from "../config.js";

let openaiClient = null;

const MAX_PROFILES_PER_PERSONA = 3;
const MAX_RECENT_CHAT_CONTEXT = 12;

const REPLY_FALLBACKS = {
  jefe: [
    "si ${author} lo vio, ya deberías haberlo arreglado",
    "${author} acaba de resumir el sprint mejor que tú",
  ],
  madre: [
    "${author} tiene razón, pero tú también respira un poco",
    "${author}, dile que parpadee de vez en cuando",
  ],
  hater: [
    "${author} llegó antes que el bugfix, qué sorpresa",
    "por una vez ${author} no va desencaminado",
  ],
  listillo: [
    "${author} se acerca, pero la explicación correcta es otra",
    "${author} rozó la respuesta buena, técnicamente",
  ],
  detector_de_fallos: [
    "${author} detectó el síntoma, yo pido reproducible",
    "vale ${author}, ahora falta el test que lo demuestre",
  ],
  noob: [
    "${author}, gracias, yo tampoco entendí esa parte",
    "${author} lo dijo y sigo sin saber si compila",
  ],
  caotico: [
    "${author} abrió la puerta y yo traje el caos",
    "${author} habló y mi timeline se incendió",
  ],
  viewer: [
    "${author}, totalmente",
  ],
};

function getOpenAiClient() {
  if (!config.openAiApiKey) {
    return null;
  }

  if (!openaiClient) {
    openaiClient = new OpenAI({ apiKey: config.openAiApiKey });
  }

  return openaiClient;
}

function pickRandomItem(items) {
  return items[Math.floor(Math.random() * items.length)];
}

function generateViewerName(persona) {
  const prefix = pickRandomItem(persona.namePattern.prefixes);
  const suffix = pickRandomItem(persona.namePattern.suffixes);
  const separator = Math.random() > 0.5 ? "" : "_";
  const numericSuffix = persona.namePattern.numbers
    ? `${separator}${Math.floor(Math.random() * 90) + 10}`
    : "";

  return `${prefix}${separator}${suffix}${numericSuffix}`;
}

function createChatProfile(persona, timestamp) {
  return {
    id: `persona:${persona.id}:${randomUUID()}`,
    personaId: persona.id,
    role: persona.role,
    author: generateViewerName(persona),
    source: "simulated",
    firstSeenAt: timestamp,
    lastSeenAt: timestamp,
    messageCount: 0,
  };
}

function selectPersistentProfile(persona, state, timestamp) {
  const existingProfiles = (state.chatProfiles ?? []).filter((profile) => profile.personaId === persona.id);
  const shouldCreateNew = existingProfiles.length === 0
    || (existingProfiles.length < MAX_PROFILES_PER_PERSONA && Math.random() > 0.65);

  if (shouldCreateNew) {
    return createChatProfile(persona, timestamp);
  }

  const rankedProfiles = [...existingProfiles].sort((left, right) => {
    const leftScore = (left.lastSeenAt ?? 0) + (Math.random() * 1_000);
    const rightScore = (right.lastSeenAt ?? 0) + (Math.random() * 1_000);
    return rightScore - leftScore;
  });

  return rankedProfiles[0];
}

function buildReplyReference(state, author) {
  const recentMessages = (state.chatHistory ?? [])
    .slice(-MAX_RECENT_CHAT_CONTEXT)
    .filter((message) => message.author !== author && message.role !== "system");

  if (recentMessages.length === 0 || Math.random() > 0.5) {
    return null;
  }

  const target = recentMessages[recentMessages.length - 1 - Math.floor(Math.random() * Math.min(4, recentMessages.length))];
  if (!target) {
    return null;
  }

  return {
    id: target.id,
    author: target.author,
    text: target.text,
  };
}

function interpolateReplyTemplate(template, replyTo) {
  return template.replaceAll("${author}", replyTo.author);
}

function buildFallbackText(event, persona, replyTo) {
  if (replyTo) {
    const replyCandidates = REPLY_FALLBACKS[persona.role] ?? REPLY_FALLBACKS.viewer;
    return interpolateReplyTemplate(pickRandomItem(replyCandidates), replyTo);
  }

  const type = event.type in FALLBACK_MESSAGES ? event.type : "unknown";
  const personaSpecificMessages = persona.fallbackByEvent?.[event.type] ?? [];
  const candidates = personaSpecificMessages.length > 0 ? personaSpecificMessages : FALLBACK_MESSAGES[type];
  return pickRandomItem(candidates);
}

function buildMessagePayload({ event, persona, profile, replyTo, text, source }) {
  return {
    author: profile.author,
    role: persona.role,
    personaId: persona.id,
    profileId: profile.id,
    profileFirstSeenAt: profile.firstSeenAt,
    text,
    kind: "chat",
    source,
    replyTo,
    context: {
      eventType: event.type,
      repliedToAuthor: replyTo?.author ?? null,
    },
  };
}

function scorePersonaForEvent(persona, event) {
  let score = persona.reactsTo.includes(event.type) ? 3 : 0;

  if (event.type === "error" && persona.role === "detector_de_fallos") {
    score += 3;
  }

  if (event.type === "idle" && persona.role === "jefe") {
    score += 2;
  }

  if (event.type === "camera_presence" && persona.role === "madre") {
    score += 2;
  }

  if ((event.type === "subscription" || event.type === "bits") && persona.role === "caotico") {
    score += 2;
  }

  return score + Math.random();
}

function selectPersonasForEvent(event) {
  const numberOfMessages = event.type === "commit" || event.type === "error" ? 2 : 1;
  return [...CHAT_PERSONAS]
    .sort((left, right) => scorePersonaForEvent(right, event) - scorePersonaForEvent(left, event))
    .slice(0, numberOfMessages);
}

async function generateOpenAiMessage(client, event, persona, state, profile, replyTo) {
  const promptParts = [
    `Score actual: ${state.score}.`,
    `Racha actual: ${state.streak}.`,
    `Viewers actuales: ${state.viewers}.`,
    `Evento: ${event.type}.`,
    `Proyecto: ${event.project ?? "unknown"}.`,
    `Metadata: ${JSON.stringify(event.metadata ?? {})}.`,
  ];

  if (replyTo) {
    promptParts.push(`Mensaje reciente de ${replyTo.author}: ${replyTo.text}.`);
    promptParts.push(`Respóndele o coméntale directamente a ${replyTo.author}.`);
  }

  const response = await client.responses.create({
    model: config.openAiModel,
    input: [
      {
        role: "system",
        content: [
          {
            type: "input_text",
            text: `Eres un usuario ficticio recurrente del chat de un stream de programación. Tu nombre visible fijo es ${profile.author}. Tu rol es ${persona.role}. Tu estilo es ${persona.style}. Responde con una sola línea, natural, graciosa y corta. Máximo 16 palabras. No uses comillas ni emojis. Si hay otro usuario mencionado, habla como si estuvieras contestándole.`,
          },
        ],
      },
      {
        role: "user",
        content: [
          {
            type: "input_text",
            text: promptParts.join(" "),
          },
        ],
      },
    ],
  });

  const text = response.output_text?.trim();
  if (!text) {
    return null;
  }

  return buildMessagePayload({
    event,
    persona,
    profile,
    replyTo,
    text,
    source: "openai",
  });
}

export async function generateMessages(event, state) {
  const selectedPersonas = selectPersonasForEvent(event);
  const client = getOpenAiClient();

  const drafts = selectedPersonas.map((persona) => {
    const profile = selectPersistentProfile(persona, state, Date.now());
    const replyTo = buildReplyReference(state, profile.author);
    return { persona, profile, replyTo };
  });

  if (!client) {
    return drafts.map(({ persona, profile, replyTo }) => buildMessagePayload({
      event,
      persona,
      profile,
      replyTo,
      text: buildFallbackText(event, persona, replyTo),
      source: "fallback",
    }));
  }

  const messages = await Promise.all(
    drafts.map(async ({ persona, profile, replyTo }) => {
      try {
        const message = await generateOpenAiMessage(client, event, persona, state, profile, replyTo);
        return message ?? buildMessagePayload({
          event,
          persona,
          profile,
          replyTo,
          text: buildFallbackText(event, persona, replyTo),
          source: "fallback",
        });
      } catch {
        return buildMessagePayload({
          event,
          persona,
          profile,
          replyTo,
          text: buildFallbackText(event, persona, replyTo),
          source: "fallback",
        });
      }
    }),
  );

  return messages;
}

export async function generateMessage(event, state) {
  const messages = await generateMessages(event, state);
  return messages[0];
}
