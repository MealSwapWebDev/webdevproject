import { useMemo } from "react";
import { MapContainer, TileLayer, Marker, Popup } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import "../../utils/leafletIconFix.js";
import { computeMidpoint } from "../../utils/geo.js";
import "./SwapMap.css";

// Default map center for when neither participant has set a location yet.
const DEFAULT_CENTER = { lat: 41.7001, lng: -86.2379 }; // Notre Dame campus

const dotIcon = (color) =>
  L.divIcon({
    className: "swap-map-dot",
    html: `<span style="background:${color}"></span>`,
    iconSize: [18, 18],
    iconAnchor: [9, 9],
  });

const YOU_ICON = dotIcon("#2563eb");
const THEM_ICON = dotIcon("#dc2626");
const MIDPOINT_ICON = dotIcon("#16a34a");
const MEETUP_ICON = dotIcon("#9333ea");

/**
 * Interactive meetup-location picker for a swap chat.
 * - "You" pin is draggable — the user sets/updates their own location by moving it.
 * - "Them" pin shows the other participant's saved location, if set.
 * - Once both are set, a suggested halfway point appears; confirming it drops
 *   a draggable meetup pin so either user can nudge it to a nearby public spot.
 */
export default function SwapMap({
  myLocation,
  otherUserName,
  otherLocation,
  meetup,
  onSetMyLocation,
  onConfirmMeetup,
}) {
  const myPosition = myLocation || DEFAULT_CENTER;

  const midpoint = useMemo(
    () => computeMidpoint(myLocation, otherLocation),
    [myLocation, otherLocation]
  );

  const center = meetup || midpoint || myPosition;

  return (
    <div className="swap-map">
      <MapContainer
        center={[center.lat, center.lng]}
        zoom={14}
        className="swap-map-container"
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />

        <Marker
          position={[myPosition.lat, myPosition.lng]}
          icon={YOU_ICON}
          draggable
          eventHandlers={{
            dragend: (e) => {
              const { lat, lng } = e.target.getLatLng();
              onSetMyLocation(lat, lng);
            },
          }}
        >
          <Popup>You{myLocation ? "" : " — drag to set your location"}</Popup>
        </Marker>

        {otherLocation && (
          <Marker position={[otherLocation.lat, otherLocation.lng]} icon={THEM_ICON}>
            <Popup>{otherUserName || "The other user"}</Popup>
          </Marker>
        )}

        {midpoint && !meetup && (
          <Marker position={[midpoint.lat, midpoint.lng]} icon={MIDPOINT_ICON}>
            <Popup>Suggested halfway point</Popup>
          </Marker>
        )}

        {meetup && (
          <Marker
            position={[meetup.lat, meetup.lng]}
            icon={MEETUP_ICON}
            draggable
            eventHandlers={{
              dragend: (e) => {
                const { lat, lng } = e.target.getLatLng();
                onConfirmMeetup(lat, lng);
              },
            }}
          >
            <Popup>Confirmed meetup spot — drag to adjust</Popup>
          </Marker>
        )}
      </MapContainer>

      {!myLocation && (
        <p className="swap-map-hint">Drag your pin (blue) to set your location.</p>
      )}

      {midpoint && !meetup && (
        <button
          type="button"
          className="swap-map-confirm-btn"
          onClick={() => onConfirmMeetup(midpoint.lat, midpoint.lng)}
        >
          Set meetup spot at halfway point
        </button>
      )}

      {meetup && (
        <p className="swap-map-hint">
          Meetup spot confirmed (purple pin) — drag it to a specific nearby
          public spot if you'd like to adjust it.
        </p>
      )}
    </div>
  );
}
