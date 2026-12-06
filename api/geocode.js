// Proxies a location search to OpenStreetMap's free Nominatim geocoder.
// Nominatim's usage policy requires a real identifying User-Agent (which a
// browser `fetch` cannot set itself) and explicitly disallows
// autocomplete-as-you-type — the client only calls this on explicit search,
// not per keystroke.

const MAX_QUERY_LENGTH = 200;

// Soft bias toward the Notre Dame / South Bend area — posts cluster there,
// but this doesn't exclude results elsewhere (bounded=0).
const VIEWBOX = "-86.28,41.72,-86.18,41.66";

export default async function handler(req, res) {
  if (req.method !== "GET") {
    res.status(405).json({ error: "Method not allowed." });
    return;
  }

  const query = (req.query.q || "").trim();

  if (!query || query.length < 3) {
    res.status(400).json({ error: "Enter at least 3 characters to search." });
    return;
  }

  if (query.length > MAX_QUERY_LENGTH) {
    res.status(400).json({ error: "Search query is too long." });
    return;
  }

  const url = new URL("https://nominatim.openstreetmap.org/search");
  url.searchParams.set("format", "jsonv2");
  url.searchParams.set("q", query);
  url.searchParams.set("limit", "5");
  url.searchParams.set("viewbox", VIEWBOX);
  url.searchParams.set("bounded", "0");

  try {
    const nominatimRes = await fetch(url, {
      headers: { "User-Agent": "MealSwapApp/1.0 (class project; campus food-sharing)" },
    });

    if (!nominatimRes.ok) {
      throw new Error(`Nominatim responded with ${nominatimRes.status}`);
    }

    const results = await nominatimRes.json();

    const suggestions = results.map((result) => ({
      // display_name's first segment is usually the place/building name —
      // this is what ends up on the card, so keep it short, not the full
      // comma-separated address.
      label: result.display_name.split(",")[0].trim(),
      fullAddress: result.display_name,
      lat: Number(result.lat),
      lon: Number(result.lon),
    }));

    res.status(200).json({ suggestions });
  } catch (error) {
    console.error("geocode error:", error);
    res.status(502).json({ error: "Could not search for that location right now." });
  }
}
