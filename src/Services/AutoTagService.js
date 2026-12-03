// Calls the /api/auto-tag serverless function (Gemini-backed) to suggest
// dietary tags from a meal's photo + text. The Gemini API key stays
// server-side in the Vercel function's env — never shipped to the client.

const fileToBase64 = (file) =>
  new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      // reader.result is "data:<mime>;base64,<data>" — strip the prefix.
      const commaIndex = reader.result.indexOf(",");
      resolve(reader.result.slice(commaIndex + 1));
    };
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });

export const suggestDietaryTags = async ({ title, description, imageFile }) => {
  const body = { title, description };

  if (imageFile) {
    body.imageBase64 = await fileToBase64(imageFile);
    body.imageMimeType = imageFile.type;
  }

  const response = await fetch("/api/auto-tag", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });

  if (!response.ok) {
    const errorBody = await response.json().catch(() => ({}));
    throw new Error(errorBody.error || "Could not get tag suggestions.");
  }

  return response.json();
};
