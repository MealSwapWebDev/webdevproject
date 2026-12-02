import Parse from "parse";

// A general location each user sets for themselves (e.g. "where I usually
// pick up/drop off"). This is intentionally its own class, NOT a field on
// _User: this backend's _User class permissions don't allow one user to
// read another user's record at all (confirmed while testing the swap
// chat — even an authenticated user's own session can't resolve another
// user's pointer), so storing it there would make it unreadable by anyone
// but its owner. A plain custom class defaults to public read/write here,
// same as Post/Comment, which is what the map needs.
const UserLocation = Parse.Object.extend("UserLocation");

// CREATE/UPDATE - set a user's location (upserts by userId).
export const setUserLocation = async (userId, lat, lng) => {
  if (!userId) {
    throw new Error("A userId is required to set a location.");
  }

  const existing = await new Parse.Query(UserLocation).equalTo("userId", userId).first();
  const row = existing || new UserLocation({ userId });
  row.set("location", new Parse.GeoPoint(lat, lng));

  return row.save();
};

// READ - {lat, lng} for a given userId, or null if they haven't set one.
export const getUserLocationByUserId = async (userId) => {
  if (!userId) return null;

  const row = await new Parse.Query(UserLocation).equalTo("userId", userId).first();
  if (!row) return null;

  const geoPoint = row.get("location");
  if (!geoPoint) return null;

  return { lat: geoPoint.latitude, lng: geoPoint.longitude };
};
