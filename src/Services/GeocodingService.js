// Calls /api/geocode (a thin proxy to OpenStreetMap's free Nominatim
// geocoder) to turn a typed address/building name into a short label plus
// coordinates.
export const searchLocations = async (query) => {
  const response = await fetch(`/api/geocode?q=${encodeURIComponent(query)}`);

  if (!response.ok) {
    const errorBody = await response.json().catch(() => ({}));
    throw new Error(errorBody.error || "Could not search for that location.");
  }

  const { suggestions } = await response.json();
  return suggestions;
};
