import { GoogleGenAI } from "@google/genai";
import { DIETARY_TAGS } from "../../src/constants/dietaryTags.js";

const MODEL = process.env.GEMINI_MODEL || "gemini-3.5-flash-lite";

const RESPONSE_SCHEMA = {
  type: "OBJECT",
  properties: {
    tags: {
      type: "ARRAY",
      items: { type: "STRING", enum: DIETARY_TAGS },
    },
  },
  required: ["tags"],
};

const PROMPT = `You are tagging a home-cooked meal post for a campus food-sharing app.
Given the meal's title, description, and (if provided) a photo, decide which of
these dietary tags clearly apply: ${DIETARY_TAGS.join(", ")}.
Only include a tag if you're reasonably confident it applies based on the
ingredients/description — an empty list is a fine answer. Do not guess.`;

// Core Gemini call, kept separate from the Vercel handler so it can be
// exercised directly with `node` (no Vercel dev server needed) while
// iterating against the live API.
export const generateTags = async ({ title, description, imageBase64, imageMimeType }) => {
  if (!process.env.GEMINI_API_KEY) {
    throw new Error("GEMINI_API_KEY is not configured.");
  }

  const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

  const parts = [];
  if (imageBase64) {
    parts.push({ inlineData: { mimeType: imageMimeType || "image/jpeg", data: imageBase64 } });
  }
  parts.push({ text: `Title: ${title || "(none given)"}\nDescription: ${description || "(none given)"}` });

  const response = await ai.models.generateContent({
    model: MODEL,
    contents: [{ role: "user", parts }],
    config: {
      systemInstruction: PROMPT,
      responseMimeType: "application/json",
      responseSchema: RESPONSE_SCHEMA,
    },
  });

  const parsed = JSON.parse(response.text);
  const tags = Array.isArray(parsed.tags)
    ? parsed.tags.filter((tag) => DIETARY_TAGS.includes(tag))
    : [];

  return { tags };
};
