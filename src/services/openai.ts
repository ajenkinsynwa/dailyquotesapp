import OpenAI from "openai";
import { config } from "../config.js";

export type GeneratedQuote = {
  text: string;
  author: string;
  category: string;
};

const openai = new OpenAI({ apiKey: config.OPENAI_API_KEY });

const QUOTE_SYSTEM = `You are a quote generator. Return only valid JSON, no markdown or extra text.
Output format: { "text": "the quote 8-18 words", "author": "Author Name", "category": "e.g. Motivation, Wisdom, Gratitude" }
Rules: short inspirational quote, 8-18 words, family friendly, no politics, no profanity.`;

export async function generateQuote(): Promise<GeneratedQuote> {
  const completion = await openai.chat.completions.create({
    model: "gpt-4o-mini",
    messages: [
      { role: "system", content: QUOTE_SYSTEM },
      { role: "user", content: "Generate one short inspirational quote." },
    ],
    response_format: { type: "json_object" },
    temperature: 0.8,
  });

  const raw = completion.choices[0]?.message?.content;
  if (!raw) throw new Error("OpenAI returned empty quote response");

  const parsed = JSON.parse(raw) as unknown;
  if (
    typeof (parsed as GeneratedQuote).text !== "string" ||
    typeof (parsed as GeneratedQuote).author !== "string" ||
    typeof (parsed as GeneratedQuote).category !== "string"
  ) {
    throw new Error("OpenAI quote response missing text, author, or category");
  }

  return parsed as GeneratedQuote;
}

const IMAGE_PROMPT =
  "A peaceful, cinematic nature scene, soft lighting, high detail, photorealistic, no text, no words, no typography, no watermark";

export async function generateBackgroundImage(): Promise<Buffer> {
  const response = await openai.images.generate({
    model: "dall-e-3",
    prompt: IMAGE_PROMPT,
    n: 1,
    size: "1024x1792", // close to 9:16, will resize to 1080x1920
    response_format: "b64_json",
    quality: "standard",
  });

  const first = response.data?.[0];
  const b64 = first?.b64_json;
  if (!b64) throw new Error("OpenAI image response missing b64_json");

  return Buffer.from(b64, "base64");
}
