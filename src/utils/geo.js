// Simple lat/lng average — accurate enough for in-area meetup distances,
// no need for great-circle midpoint math at this scale.
export const computeMidpoint = (a, b) => {
  if (!a || !b) return null;

  return {
    lat: (a.lat + b.lat) / 2,
    lng: (a.lng + b.lng) / 2,
  };
};
