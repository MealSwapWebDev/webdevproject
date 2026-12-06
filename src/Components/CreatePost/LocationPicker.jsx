import { useState } from "react";
import { searchLocations } from "../../Services/GeocodingService.js";
import LocationConfirmMap from "./LocationConfirmMap.jsx";
import "./LocationPicker.css";

// Search-then-select location input. Deliberately not live-as-you-type —
// Nominatim's usage policy disallows autocomplete-style querying on every
// keystroke, so search only runs on an explicit action (button/Enter).
export default function LocationPicker({ value, onSelect }) {
  const [query, setQuery] = useState("");
  const [suggestions, setSuggestions] = useState([]);
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState("");
  // The suggestion the user clicked, pending a look at the map before it's
  // actually committed as the post's location.
  const [pendingSuggestion, setPendingSuggestion] = useState(null);

  const handleSearch = async () => {
    if (query.trim().length < 3) {
      setSearchError("Enter at least 3 characters to search.");
      return;
    }

    setSearching(true);
    setSearchError("");

    try {
      const results = await searchLocations(query.trim());
      setSuggestions(results);
      if (results.length === 0) {
        setSearchError("No matches found — try a different search.");
      }
    } catch (error) {
      console.error("Error searching locations:", error);
      setSearchError(error.message || "Could not search for that location.");
    } finally {
      setSearching(false);
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === "Enter") {
      e.preventDefault();
      handleSearch();
    }
  };

  const handleConfirm = ({ label, lat, lng }) => {
    onSelect(label, { lat, lng });
    setPendingSuggestion(null);
    setSuggestions([]);
    setQuery("");
  };

  if (value) {
    return (
      <p>
        Location: <strong>{value}</strong>{" "}
        <button type="button" onClick={() => onSelect("", null)}>
          Change
        </button>
      </p>
    );
  }

  if (pendingSuggestion) {
    return (
      <LocationConfirmMap
        label={pendingSuggestion.label}
        fullAddress={pendingSuggestion.fullAddress}
        lat={pendingSuggestion.lat}
        lng={pendingSuggestion.lon}
        onConfirm={handleConfirm}
        onBack={() => setPendingSuggestion(null)}
      />
    );
  }

  return (
    <div>
      <label htmlFor="post-location-search">Location</label>
      <input
        id="post-location-search"
        type="text"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        onKeyDown={handleKeyDown}
        placeholder="Search for a building or address..."
      />
      <button type="button" onClick={handleSearch} disabled={searching}>
        {searching ? "Searching..." : "Search"}
      </button>

      {searchError && <p role="alert">{searchError}</p>}

      {suggestions.length > 0 && (
        <ul className="location-suggestions">
          {suggestions.map((suggestion) => (
            <li key={`${suggestion.lat},${suggestion.lon}`}>
              <button type="button" onClick={() => setPendingSuggestion(suggestion)}>
                <strong>{suggestion.label}</strong>
                <span className="location-suggestion-address">{suggestion.fullAddress}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
