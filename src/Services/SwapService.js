import Parse from "parse";

const SwapSession = Parse.Object.extend("SwapSession");
const Post = Parse.Object.extend("Post");

// This class is the "conversation container" linking a post, its owner, and
// whoever requested the swap — it does NOT hold message content. Message
// storage/sending is a separate concern (see the messaging feature work).
//
// Note: requesterName/ownerName are stored directly on the session (same
// pattern Post already uses for cookName) rather than read live off the
// _User pointers. This backend's _User class permissions don't let one
// user read another user's record at all, so a live join would just come
// back empty — confirmed while testing this feature end-to-end.

// CREATE/READ - find the existing session for this (post, requester) pair,
// or start a new one if this is the first time this user has requested it.
export const createOrGetSwapSession = async ({
  postId,
  requesterId,
  requesterName,
  ownerId,
  ownerName,
}) => {
  if (!postId || !requesterId || !ownerId) {
    throw new Error("postId, requesterId, and ownerId are all required.");
  }

  if (requesterId === ownerId) {
    throw new Error("You can't request a swap on your own post.");
  }

  const postPointer = Post.createWithoutData(postId);
  const requesterPointer = Parse.User.createWithoutData(requesterId);
  const ownerPointer = Parse.User.createWithoutData(ownerId);

  const existing = await new Parse.Query(SwapSession)
    .equalTo("post", postPointer)
    .equalTo("requester", requesterPointer)
    .ascending("createdAt")
    .first();

  if (existing) {
    return existing;
  }

  const session = new SwapSession({
    post: postPointer,
    requester: requesterPointer,
    requesterName: requesterName || "Unknown user",
    owner: ownerPointer,
    ownerName: ownerName || "Unknown user",
    status: "pending",
  });

  await session.save();

  // There's no backend transaction/unique-index support on this app, so a
  // near-simultaneous duplicate request (e.g. a fast double-click) can race
  // past the "existing" check above and create a second session for the
  // same (post, requester) pair. Re-check right after saving: if that
  // happened, keep only the oldest row and discard the rest.
  const allForPair = await new Parse.Query(SwapSession)
    .equalTo("post", postPointer)
    .equalTo("requester", requesterPointer)
    .ascending("createdAt")
    .find();

  if (allForPair.length <= 1) {
    return session;
  }

  const [winner, ...duplicates] = allForPair;
  await Promise.all(
    duplicates
      .filter((duplicate) => duplicate.id !== winner.id)
      .map((duplicate) => duplicate.destroy().catch(() => {}))
  );

  return winner;
};

// READ - get a single swap session. Deliberately does NOT .include()
// "requester"/"owner" — on this backend, including a pointer the current
// user isn't allowed to read drops the field to undefined entirely, which
// is worse than the plain (unfetched) pointer you get without include().
// The plain pointer still carries .id, which is all this app needs for
// ownership checks and location lookups; display names come from
// requesterName/ownerName instead.
export const getSwapSessionById = (id) => {
  if (!id) {
    throw new Error("A swap session ID is required.");
  }

  return new Parse.Query(SwapSession).include("post").get(id);
};

// READ - all swap sessions a user is part of (as either requester or
// owner), newest first. Used for the /messages inbox list.
export const getSwapSessionsForUserId = (userId) => {
  if (!userId) {
    throw new Error("A userId is required.");
  }

  const userPointer = Parse.User.createWithoutData(userId);

  const asRequester = new Parse.Query(SwapSession).equalTo("requester", userPointer);
  const asOwner = new Parse.Query(SwapSession).equalTo("owner", userPointer);

  return Parse.Query.or(asRequester, asOwner)
    .include("post")
    .descending("createdAt")
    .find();
};

// Given a loaded session and the current user's id, returns the other
// participant's display name (from the denormalized fields above).
export const getOtherParticipantName = (session, currentUserId) => {
  const requester = session.get("requester");
  const isRequesterMe = Boolean(requester && currentUserId && requester.id === currentUserId);

  return isRequesterMe
    ? session.get("ownerName") || "Unknown user"
    : session.get("requesterName") || "Unknown user";
};

// Given a loaded session and the current user's id, returns the other
// participant's _User id (for location lookups) — works even though the
// full _User object can't be read, since the raw pointer still has .id.
export const getOtherParticipantId = (session, currentUserId) => {
  const requester = session.get("requester");
  const owner = session.get("owner");
  const isRequesterMe = Boolean(requester && currentUserId && requester.id === currentUserId);

  const other = isRequesterMe ? owner : requester;
  return other ? other.id : null;
};

// UPDATE - save the agreed meetup spot/time once both users confirm it.
export const confirmMeetup = async (sessionId, { lat, lng, time }) => {
  if (!sessionId) {
    throw new Error("A swap session ID is required.");
  }

  const session = SwapSession.createWithoutData(sessionId);
  session.set("meetupLat", lat);
  session.set("meetupLng", lng);
  if (time) {
    session.set("meetupTime", time);
  }
  session.set("status", "active");

  return session.save();
};
