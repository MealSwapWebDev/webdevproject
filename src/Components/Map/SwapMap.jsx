import { useMemo } from "react";
import { MapContainer, TileLayer, Marker, Popup, ZoomControl } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import "../../utils/leafletIconFix.js";
import { computeMidpoint } from "../../utils/geo.js";
import "./SwapMap.css";
import { MapPinCheck } from "lucide-react";
import { Button } from "../ui/button.jsx";

// Default map center for when neither participant has set a location yet.
const DEFAULT_CENTER = { lat: 41.7001, lng: -86.2379 }; // Notre Dame campus

const dotIcon = (color) =>
  L.divIcon({
    className: "swap-map-dot",
    html: `<span style="background:${color}"></span>`,
    iconSize: [16, 16],
    iconAnchor: [8, 8],
  });

// Pin colors come from the theme's chart tokens (index.css).
const YOU_COLOR = "var(--chart-1)";
const THEM_COLOR = "var(--chart-2)";
const MIDPOINT_COLOR = "var(--chart-3)";
const MEETUP_COLOR = "var(--chart-4)";

const YOU_ICON = dotIcon(YOU_COLOR);
const THEM_ICON = dotIcon(THEM_COLOR);
const MIDPOINT_ICON = dotIcon(MIDPOINT_COLOR);
const MEETUP_ICON = dotIcon(MEETUP_COLOR);

const LegendDot = ({ color, label }) => (
  <span className="swap-map-legend-item">
    <span className="swap-map-legend-dot" style={{ background: color }} />
    {label}
  </span>
);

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
        zoomControl={false}
        scrollWheelZoom
        className="swap-map-container"
      >
        <ZoomControl position="bottomright" />

        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          maxZoom={19}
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

      <div className="swap-map-legend">
        <LegendDot color={YOU_COLOR} label="You" />
        {otherLocation && <LegendDot color={THEM_COLOR} label={otherUserName || "Them"} />}
        {midpoint && !meetup && <LegendDot color={MIDPOINT_COLOR} label="Halfway point" />}
        {meetup && <LegendDot color={MEETUP_COLOR} label="Meetup spot" />}
      </div>

      <div className="swap-map-action">
        {!myLocation && <p className="swap-map-hint">Drag your pin to set your location.</p>}

        {midpoint && !meetup && (
          <Button
            type="button"
            size="sm"
            onClick={() => onConfirmMeetup(midpoint.lat, midpoint.lng)}
          >
            <MapPinCheck aria-hidden="true" />
            Set meetup spot at halfway point
          </Button>
        )}

        {meetup && (
          <p className="swap-map-hint">Meetup confirmed — drag its pin to adjust.</p>
        )}
      </div>
    </div>
  );
}
