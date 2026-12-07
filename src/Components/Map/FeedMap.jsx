import { useEffect, useMemo, useRef, useState } from "react";
import { MapContainer, TileLayer, Marker, Popup, Tooltip, ZoomControl, useMap, useMapEvents } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import "../../utils/leafletIconFix.js";
import "./FeedMap.css";
import TransactionBadge from "../Shared/TransactionBadge.jsx";
import { formatPrice } from "../../utils/formatPrice.js";

// Default map center/zoom for when no visible post has a location yet.
const DEFAULT_CENTER = { lat: 41.7001, lng: -86.2379 }; // Notre Dame campus
const DEFAULT_ZOOM = 14;

// Hover bumps the size as a "you're looking at this one" cue; selection
// changes the color as a persistent "this one's open" cue. Both can apply
// at once (bigger AND blue).
const pinIcon = ({ hovered, selected }) => {
  const classes = ["feed-map-dot-inner"];
  if (hovered) classes.push("feed-map-dot-hovered");
  if (selected) classes.push("feed-map-dot-selected");

  return L.divIcon({
    className: "feed-map-dot",
    html: `<span class="${classes.join(" ")}"></span>`,
    iconSize: hovered ? [22, 22] : [16, 16],
    iconAnchor: hovered ? [11, 11] : [8, 8],
  });
};

// Keeps the map framed around whichever pins are currently visible (e.g.
// after the dietary-tag filter or search narrows the list). Skips the very
// first run so the initial view is whatever InitialView/FlyToUserLocation
// set it to, instead of zooming out to fit every post on first load.
function FitBoundsToPoints({ points }) {
  const map = useMap();
  const isFirstRun = useRef(true);

  useEffect(() => {
    if (isFirstRun.current) {
      isFirstRun.current = false;
      return;
    }

    if (points.length === 0) return;

    if (points.length === 1) {
      map.setView([points[0].lat, points[0].lng], DEFAULT_ZOOM);
      return;
    }

    const bounds = L.latLngBounds(points.map((p) => [p.lat, p.lng]));
    map.fitBounds(bounds, { padding: [30, 30] });
    // points is compared by value below, not by reference
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [JSON.stringify(points)]);

  return null;
}

// Pans (once) to the user's location as soon as geolocation resolves,
// instead of leaving the map at the default campus view.
function FlyToUserLocation({ location }) {
  const map = useMap();
  const hasFlown = useRef(false);

  useEffect(() => {
    if (!location || hasFlown.current) return;
    hasFlown.current = true;
    map.flyTo([location.lat, location.lng], DEFAULT_ZOOM);
  }, [map, location]);

  return null;
}

// Reports the map's current visible bounds up to the parent (Home.jsx),
// so the card list can be narrowed to only what's in view.
function BoundsReporter({ onBoundsChange }) {
  const map = useMapEvents({
    moveend: () => onBoundsChange && onBoundsChange(map.getBounds()),
    zoomend: () => onBoundsChange && onBoundsChange(map.getBounds()),
  });

  useEffect(() => {
    if (onBoundsChange) onBoundsChange(map.getBounds());
    // Only report the initial bounds once, on mount.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return null;
}

/**
 * Airbnb-style companion map for the feed: one pin per currently-visible
 * post that has a geoLocation set.
 * - Hovering a pin shows a minimal tooltip (title only) and syncs with the
 *   matching card's hover highlight (and vice versa).
 * - Clicking a pin toggles it "selected" (a distinct pin color) and opens a
 *   streamlined mini version of the card as a popup.
 */
export default function FeedMap({
  posts,
  hoveredPostId,
  onHoverPost,
  selectedPostId,
  onSelectPost,
  onBoundsChange,
}) {
  // "pending" | "granted" | "denied" | "unsupported" — only used to show a
  // small fallback note; the browser's own permission prompt is what
  // actually asks the user to accept or deny location access.
  const [locationStatus, setLocationStatus] = useState("pending");
  const [userLocation, setUserLocation] = useState(null);

  /* eslint-disable react-hooks/set-state-in-effect */
  useEffect(() => {
    if (!navigator.geolocation) {
      setLocationStatus("unsupported");
      return;
    }

    navigator.geolocation.getCurrentPosition(
      (position) => {
        setUserLocation({
          lat: position.coords.latitude,
          lng: position.coords.longitude,
        });
        setLocationStatus("granted");
      },
      () => {
        setLocationStatus("denied");
      },
      { timeout: 10000 }
    );
  }, []);
  /* eslint-enable react-hooks/set-state-in-effect */

  const pins = useMemo(
    () =>
      posts
        .map((post) => {
          const geo = post.get("geoLocation");
          if (!geo) return null;

          return {
            id: post.id,
            lat: geo.latitude,
            lng: geo.longitude,
            title: post.get("title") || "Untitled meal",
            cookName: post.get("cookName") || "Unknown cook",
            imageUrl: post.get("imageUrl") || null,
            dietaryTags: post.get("dietaryTags") || [],
            transactionType: post.get("transactionType") || null,
            price: formatPrice(post.get("price")),
          };
        })
        .filter(Boolean),
    [posts]
  );

  const points = useMemo(() => pins.map(({ lat, lng }) => ({ lat, lng })), [pins]);

  return (
    <div className="feed-map">
      <MapContainer
        center={[DEFAULT_CENTER.lat, DEFAULT_CENTER.lng]}
        zoom={DEFAULT_ZOOM}
        zoomControl={false}
        scrollWheelZoom
        className="feed-map-container"
      >
        <ZoomControl position="bottomright" />

        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          maxZoom={19}
        />

        <FitBoundsToPoints points={points} />
        <FlyToUserLocation location={userLocation} />
        <BoundsReporter onBoundsChange={onBoundsChange} />

        {pins.map((pin) => (
          <Marker
            key={pin.id}
            position={[pin.lat, pin.lng]}
            icon={pinIcon({
              hovered: hoveredPostId === pin.id,
              selected: selectedPostId === pin.id,
            })}
            eventHandlers={{
              mouseover: () => onHoverPost && onHoverPost(pin.id),
              mouseout: () => onHoverPost && onHoverPost(null),
              click: () =>
                onSelectPost &&
                onSelectPost((current) => (current === pin.id ? null : pin.id)),
            }}
          >
            <Tooltip direction="top" offset={[0, -10]} opacity={0.95}>
              {pin.title}
            </Tooltip>

            <Popup className="feed-map-popup" minWidth={180}>
              <div className="feed-map-popup-card">
                {pin.imageUrl ? (
                  <img src={pin.imageUrl} alt={pin.title} className="feed-map-popup-image" />
                ) : (
                  <div className="feed-map-popup-image feed-map-popup-image-placeholder">🍽️</div>
                )}
                <div className="feed-map-popup-body">
                  <div className="flex w-full items-center justify-between gap-2">
                    <TransactionBadge type={pin.transactionType} />
                    {pin.price && <span className="font-semibold">{pin.price}</span>}
                  </div>
                  <strong>{pin.title}</strong>
                  <span className="feed-map-popup-cook">{pin.cookName}</span>
                  {pin.dietaryTags.length > 0 && (
                    <span className="feed-map-popup-tags">{pin.dietaryTags.join(" · ")}</span>
                  )}
                </div>
              </div>
            </Popup>
          </Marker>
        ))}
      </MapContainer>

      {pins.length === 0 && (
        <p className="feed-map-empty">
          None of the meals shown right now have a map location set yet.
        </p>
      )}

      {locationStatus === "denied" && (
        <p className="feed-map-empty">
          Location access denied — showing the Notre Dame campus by default.
        </p>
      )}
      {locationStatus === "unsupported" && (
        <p className="feed-map-empty">
          Your browser doesn't support location — showing the Notre Dame campus by default.
        </p>
      )}
    </div>
  );
}
