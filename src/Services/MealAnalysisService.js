// Calls the /api/analyze-meal serverless function (Gemini-backed) to
// estimate a title, description, and dietary tags from a meal photo. The
// Gemini API key stays server-side in the Vercel function's env — never
// shipped to the client.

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

export const analyzeMealPhoto = async (imageFile) => {
  const imageBase64 = await fileToBase64(imageFile);

  const response = await fetch("/api/analyze-meal", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ imageBase64, imageMimeType: imageFile.type }),
  });

  if (!response.ok) {
    const errorBody = await response.json().catch(() => ({}));
    throw new Error(errorBody.error || "Could not analyze this photo.");
  }

  return response.json();
};
