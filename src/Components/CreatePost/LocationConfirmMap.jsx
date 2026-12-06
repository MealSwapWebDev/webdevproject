import { useState, useRef } from "react";
import { MapContainer, TileLayer, Marker } from "react-leaflet";
import "leaflet/dist/leaflet.css";
import "../../utils/leafletIconFix.js";
import "./LocationConfirmMap.css";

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
    <div className="location-confirm">
      <p className="location-confirm-address">{fullAddress || label}</p>
      <p className="location-confirm-hint">Drag the pin if this isn't quite right.</p>

      <div className="location-confirm-map">
        <MapContainer
          center={[position.lat, position.lng]}
          zoom={CONFIRM_ZOOM}
          scrollWheelZoom
          className="location-confirm-map-container"
        >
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

      <div className="location-confirm-actions">
        <button
          type="button"
          onClick={() => onConfirm({ label, lat: position.lat, lng: position.lng })}
        >
          Confirm Location
        </button>
        <button type="button" onClick={onBack}>
          Back to search results
        </button>
      </div>
    </div>
  );
}
