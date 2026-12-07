import { useState } from "react";
import { searchLocations } from "../../Services/GeocodingService.js";
import LocationConfirmMap from "./LocationConfirmMap.jsx";
import { Loader2, MapPin, Search } from "lucide-react";
import { Button } from "../ui/button.jsx";
import { Input } from "../ui/input.jsx";
import { Label } from "../ui/label.jsx";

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
      <p className="flex items-center gap-2 rounded-lg border bg-card px-3 py-2 text-sm">
        <MapPin className="size-4 shrink-0 text-primary" aria-hidden="true" />
        <span className="min-w-0 flex-1">
          Location: <strong>{value}</strong>
        </span>
        <Button type="button" variant="outline" size="sm" onClick={() => onSelect("", null)}>
          Change
        </Button>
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
    <div className="grid gap-2">
      <Label htmlFor="post-location-search">Location</Label>
      <div className="flex gap-2">
        <Input
          id="post-location-search"
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Search for a building or address..."
        />
        <Button type="button" variant="secondary" onClick={handleSearch} disabled={searching}>
          {searching ? (
            <Loader2 className="animate-spin" aria-hidden="true" />
          ) : (
            <Search aria-hidden="true" />
          )}
          {searching ? "Searching..." : "Search"}
        </Button>
      </div>

      {searchError && (
        <p role="alert" className="text-sm text-destructive">
          {searchError}
        </p>
      )}

      {suggestions.length > 0 && (
        <ul className="grid gap-1 rounded-lg border bg-card p-1">
          {suggestions.map((suggestion) => (
            <li key={`${suggestion.lat},${suggestion.lon}`}>
              <button
                type="button"
                onClick={() => setPendingSuggestion(suggestion)}
                className="flex w-full flex-col items-start rounded-md px-3 py-2 text-left transition-colors hover:bg-accent focus-visible:bg-accent focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none"
              >
                <strong className="text-sm">{suggestion.label}</strong>
                <span className="text-xs text-muted-foreground">{suggestion.fullAddress}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
