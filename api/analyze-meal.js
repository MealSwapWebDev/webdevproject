import { analyzeMealPhoto } from "./lib/analyzeMealPhoto.js";

// Generous but bounded — guards against an oversized request blowing up
// the function or burning through the free-tier quota on one call.
const MAX_IMAGE_BASE64_LENGTH = 6_000_000; // ~4.5MB decoded

export default async function handler(req, res) {
  if (req.method !== "POST") {
    res.status(405).json({ error: "Method not allowed." });
    return;
  }

  const { imageBase64, imageMimeType } = req.body || {};

  if (!imageBase64) {
    res.status(400).json({ error: "An image is required." });
    return;
  }

  if (imageBase64.length > MAX_IMAGE_BASE64_LENGTH) {
    res.status(400).json({ error: "Image is too large." });
    return;
  }

  try {
    const result = await analyzeMealPhoto({ imageBase64, imageMimeType });
    res.status(200).json(result);
  } catch (error) {
    console.error("analyze-meal error:", error);
    res.status(502).json({ error: "Could not analyze this photo right now." });
  }
}
