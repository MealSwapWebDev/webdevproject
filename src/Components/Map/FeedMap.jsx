import { useEffect, useMemo } from "react";
import { MapContainer, TileLayer, Marker, Popup, ZoomControl, useMap } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import "../../utils/leafletIconFix.js";
import "./FeedMap.css";

// Default map center/zoom for when no visible post has a location yet.
const DEFAULT_CENTER = { lat: 41.7001, lng: -86.2379 }; // Notre Dame campus
const DEFAULT_ZOOM = 14;

const pinIcon = (highlighted) =>
  L.divIcon({
    className: "feed-map-dot",
    html: `<span class="${highlighted ? "feed-map-dot-highlighted" : ""}"></span>`,
    iconSize: highlighted ? [22, 22] : [16, 16],
    iconAnchor: highlighted ? [11, 11] : [8, 8],
  });

// Keeps the map framed around whichever pins are currently visible (e.g.
// after the dietary-tag filter or search narrows the list).
function FitBoundsToPoints({ points }) {
  const map = useMap();

  useEffect(() => {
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

/**
 * Airbnb-style companion map for the feed: one pin per currently-visible
 * post that has a geoLocation set. Hovering/clicking a pin highlights the
 * matching card (and vice versa, driven by the hoveredPostId/onHoverPost
 * props shared with FeedList).
 */
export default function FeedMap({ posts, hoveredPostId, onHoverPost }) {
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

        {pins.map((pin) => (
          <Marker
            key={pin.id}
            position={[pin.lat, pin.lng]}
            icon={pinIcon(hoveredPostId === pin.id)}
            eventHandlers={{
              mouseover: () => onHoverPost && onHoverPost(pin.id),
              mouseout: () => onHoverPost && onHoverPost(null),
              click: () => onHoverPost && onHoverPost(pin.id),
            }}
          >
            <Popup>
              <strong>{pin.title}</strong>
              <br />
              {pin.cookName}
            </Popup>
          </Marker>
        ))}
      </MapContainer>

      {pins.length === 0 && (
        <p className="feed-map-empty">
          None of the meals shown right now have a map location set yet.
        </p>
      )}
    </div>
  );
}
