import { useEffect } from "react";
import { useMap } from "react-leaflet";

// Dialog open animation length (tw-animate "duration-200") plus a little slack.
const DIALOG_ANIMATION_MS = 250;

/**
 * Render inside a <MapContainer> that can mount while its container is still
 * changing size (e.g. inside an opening shadcn Dialog). Leaflet measures its
 * container once, so without this the tiles can render gray or offset.
 * Calls map.invalidateSize() on the next frame, after the dialog animation,
 * and whenever the container is resized. UI-only; renders nothing.
 */
export default function InvalidateMapSize() {
  const map = useMap();

  useEffect(() => {
    const invalidate = () => map.invalidateSize();

    const frameId = requestAnimationFrame(invalidate);
    const timeoutId = setTimeout(invalidate, DIALOG_ANIMATION_MS);

    const observer = new ResizeObserver(invalidate);
    observer.observe(map.getContainer());

    return () => {
      cancelAnimationFrame(frameId);
      clearTimeout(timeoutId);
      observer.disconnect();
    };
  }, [map]);

  return null;
}
