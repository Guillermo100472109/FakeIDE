import OpenAI from "openai";
import { CHAT_AUTHORS, FALLBACK_MESSAGES } from "../constants.js";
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

function buildFallbackMessage(event) {
  const type = event.type in FALLBACK_MESSAGES ? event.type : "unknown";
  return {
    author: pickRandomItem(CHAT_AUTHORS),
    text: pickRandomItem(FALLBACK_MESSAGES[type]),
    kind: "chat",
    source: "fallback",
  };
}

export async function generateMessage(event) {
  const client = getOpenAiClient();
  if (!client) {
    return buildFallbackMessage(event);
  }

  try {
    const response = await client.responses.create({
      model: config.openAiModel,
      input: [
        {
          role: "system",
          content: [
            {
              type: "input_text",
              text: "Eres un espectador ficticio de un stream de programación. Responde con un mensaje corto, gracioso y natural. Máximo 12 palabras.",
            },
          ],
        },
        {
          role: "user",
          content: [
            {
              type: "input_text",
              text: `Evento: ${event.type}. Proyecto: ${event.project ?? "unknown"}. Metadata: ${JSON.stringify(event.metadata ?? {})}`,
            },
          ],
        },
      ],
    });

    const text = response.output_text?.trim();
    if (!text) {
      return buildFallbackMessage(event);
    }

    return {
      author: pickRandomItem(CHAT_AUTHORS),
      text,
      kind: "chat",
      source: "openai",
    };
  } catch {
    return buildFallbackMessage(event);
  }
}
