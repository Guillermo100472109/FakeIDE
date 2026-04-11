import OpenAI from "openai";
import { CHAT_PERSONAS, FALLBACK_MESSAGES } from "../constants.js";
import { config } from "../config.js";

let openaiClient = null;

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

function buildFallbackMessage(event, persona, author) {
  const type = event.type in FALLBACK_MESSAGES ? event.type : "unknown";
  const personaSpecificMessages = persona.fallbackByEvent?.[event.type] ?? [];
  const candidates = personaSpecificMessages.length > 0 ? personaSpecificMessages : FALLBACK_MESSAGES[type];

  return {
    author,
    role: persona.role,
    personaId: persona.id,
    text: pickRandomItem(candidates),
    kind: "chat",
    source: "fallback",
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

async function generateOpenAiMessage(client, event, persona, state) {
  const author = generateViewerName(persona);
  const response = await client.responses.create({
    model: config.openAiModel,
    input: [
      {
        role: "system",
        content: [
          {
            type: "input_text",
            text: `Eres un usuario ficticio del chat de un stream de programación. Tu nombre visible es ${author}. Tu rol es ${persona.role}. Tu estilo es ${persona.style}. Responde con una sola línea, natural, graciosa y corta. Máximo 14 palabras. No uses comillas ni emojis.`,
          },
        ],
      },
      {
        role: "user",
        content: [
          {
            type: "input_text",
            text: `Score actual: ${state.score}. Racha actual: ${state.streak}. Viewers actuales: ${state.viewers}. Evento: ${event.type}. Proyecto: ${event.project ?? "unknown"}. Metadata: ${JSON.stringify(event.metadata ?? {})}`,
          },
        ],
      },
    ],
  });

  const text = response.output_text?.trim();
  if (!text) {
    return null;
  }

  return {
    author,
    role: persona.role,
    personaId: persona.id,
    text,
    kind: "chat",
    source: "openai",
  };
}

export async function generateMessages(event, state) {
  const selectedPersonas = selectPersonasForEvent(event);
  const client = getOpenAiClient();

  if (!client) {
    return selectedPersonas.map((persona) => buildFallbackMessage(event, persona, generateViewerName(persona)));
  }

  const messages = await Promise.all(
    selectedPersonas.map(async (persona) => {
      try {
        const message = await generateOpenAiMessage(client, event, persona, state);
        return message ?? buildFallbackMessage(event, persona, generateViewerName(persona));
      } catch {
        return buildFallbackMessage(event, persona, generateViewerName(persona));
      }
    }),
  );

  return messages;
}

export async function generateMessage(event, state) {
  const messages = await generateMessages(event, state);
  return messages[0];
}
