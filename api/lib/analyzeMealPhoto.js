import { GoogleGenAI } from "@google/genai";
import { DIETARY_TAGS } from "../../src/constants/dietaryTags.js";

const MODEL = process.env.GEMINI_MODEL || "gemini-3.5-flash-lite";

const RESPONSE_SCHEMA = {
  type: "OBJECT",
  properties: {
    title: { type: "STRING" },
    description: { type: "STRING" },
    tags: {
      type: "ARRAY",
      items: { type: "STRING", enum: DIETARY_TAGS },
    },
  },
  required: ["title", "description", "tags"],
};

const PROMPT = `You are helping a user fill out a create-post form on a campus
food-sharing app, from a single photo of a home-cooked meal.

Look at the photo and estimate:
- title: a short, appetizing name for the dish (e.g. "Chicken Parmesan").
- description: two to three sentences. First, an appetizing description of
  the dish and its likely preparation. Then, a rough estimate of the main
  ingredients you can see or reasonably infer (e.g. "Looks like it's made
  with grilled chicken, melted mozzarella, and marinara over spaghetti.").
  Base this only on what's visible or reasonably inferred — don't invent a
  precise recipe. Do not estimate or mention calories, macros, or exact
  nutrition facts; this app deliberately leaves those out as too unreliable
  to guess from a photo.
- tags: which of these dietary tags clearly apply: ${DIETARY_TAGS.join(", ")}.
  Only include a tag if you're reasonably confident based on what's visible —
  an empty list is a fine answer. Do not guess.

The user will review and can edit everything before posting, so an
approximate, reasonable guess is fine. If the photo doesn't look like food at
all, return empty strings for title/description and an empty tags array.`;

// Core Gemini call, kept separate from the Vercel handler so it can be
// exercised directly with `node` (no Vercel dev server needed) while
// iterating against the live API.
export const analyzeMealPhoto = async ({ imageBase64, imageMimeType }) => {
  if (!process.env.GEMINI_API_KEY) {
    throw new Error("GEMINI_API_KEY is not configured.");
  }

  if (!imageBase64) {
    throw new Error("An image is required to analyze a meal photo.");
  }

  const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

  const response = await ai.models.generateContent({
    model: MODEL,
    contents: [
      {
        role: "user",
        parts: [{ inlineData: { mimeType: imageMimeType || "image/jpeg", data: imageBase64 } }],
      },
    ],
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

  return {
    title: typeof parsed.title === "string" ? parsed.title : "",
    description: typeof parsed.description === "string" ? parsed.description : "",
    tags,
  };
};
