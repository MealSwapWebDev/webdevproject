import { useState, useRef } from "react";
import { MapContainer, TileLayer, Marker } from "react-leaflet";
import { Check, ChevronLeft } from "lucide-react";
import "leaflet/dist/leaflet.css";
import "../../utils/leafletIconFix.js";
import InvalidateMapSize from "../Map/InvalidateMapSize.jsx";
import { Button } from "../ui/button.jsx";

const CONFIRM_ZOOM = 17;

// A confirmation step between picking a geocoder suggestion and actually
// setting the post's location: geocoding isn't always right (a building
// name search can return a same-named place in a different city entirely),
// so this shows the pin on an actual map and lets the user drag it to
// correct it before committing.
export default function LocationConfirmMap({ label, fullAddress, lat, lng, onConfirm, onBack }) {
  const [position, setPosition] = useState({ lat, lng });
  const markerRef = useRef(null);

  const handleDragEnd = () => {
    const marker = markerRef.current;
    if (!marker) return;

    const { lat: newLat, lng: newLng } = marker.getLatLng();
    setPosition({ lat: newLat, lng: newLng });
  };

  return (
    <div className="grid gap-2">
      <p className="text-sm font-semibold">{fullAddress || label}</p>
      <p className="text-sm text-muted-foreground">Drag the pin if this isn't quite right.</p>

      {/* relative/isolate/z-0: keeps Leaflet's z-indexes inside the map so it
          never draws over dialogs or dropdowns. */}
      <div className="relative isolate z-0 h-56 w-full overflow-hidden rounded-lg border">
        <MapContainer
          center={[position.lat, position.lng]}
          zoom={CONFIRM_ZOOM}
          scrollWheelZoom
          className="size-full font-[inherit] [&_.leaflet-tile]:[filter:saturate(0.6)_brightness(1.08)_contrast(0.95)]"
        >
          <InvalidateMapSize />
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
            maxZoom={19}
          />
          <Marker
            position={[position.lat, position.lng]}
            draggable
            eventHandlers={{ dragend: handleDragEnd }}
            ref={markerRef}
          />
        </MapContainer>
      </div>

      <div className="flex flex-wrap gap-2">
        <Button
          type="button"
          size="sm"
          onClick={() => onConfirm({ label, lat: position.lat, lng: position.lng })}
        >
          <Check aria-hidden="true" />
          Confirm Location
        </Button>
        <Button type="button" variant="ghost" size="sm" onClick={onBack}>
          <ChevronLeft aria-hidden="true" />
          Back to search results
        </Button>
      </div>
    </div>
  );
}
