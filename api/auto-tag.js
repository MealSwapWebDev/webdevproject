import { generateTags } from "./lib/generateTags.js";

// Generous but bounded — guards against an oversized request blowing up
// the function or burning through the free-tier quota on one call.
const MAX_IMAGE_BASE64_LENGTH = 6_000_000; // ~4.5MB decoded
const MAX_TEXT_LENGTH = 2000;

export default async function handler(req, res) {
  if (req.method !== "POST") {
    res.status(405).json({ error: "Method not allowed." });
    return;
  }

  const { title, description, imageBase64, imageMimeType } = req.body || {};

  if (!title && !description && !imageBase64) {
    res.status(400).json({ error: "Provide a title, description, or image to tag." });
    return;
  }

  if ((title && title.length > MAX_TEXT_LENGTH) || (description && description.length > MAX_TEXT_LENGTH)) {
    res.status(400).json({ error: "Title/description is too long." });
    return;
  }

  if (imageBase64 && imageBase64.length > MAX_IMAGE_BASE64_LENGTH) {
    res.status(400).json({ error: "Image is too large." });
    return;
  }

  try {
    const result = await generateTags({ title, description, imageBase64, imageMimeType });
    res.status(200).json(result);
  } catch (error) {
    console.error("auto-tag error:", error);
    res.status(502).json({ error: "Could not generate tag suggestions right now." });
  }
}
