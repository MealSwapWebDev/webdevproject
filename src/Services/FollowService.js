import Parse from "parse";

const Follow = Parse.Object.extend("Follow");

// This backend's _User class permissions don't let one user read another
// user's record at all (see SwapService.js), so follower/following display
// names are denormalized onto the Follow record at follow-time, the same
// way SwapSession stores requesterName/ownerName.

// Retries a query once on a transient Back4App 500, same pattern used by
// getAllPosts/getCommentsByPostId.
const withRetry = async (queryFn) => {
  let lastError;

  for (let attempt = 0; attempt < 2; attempt += 1) {
    try {
      return await queryFn();
    } catch (error) {
      lastError = error;
      if (attempt === 0) {
        await new Promise((resolve) => setTimeout(resolve, 500));
      }
    }
  }

  throw lastError;
};

// CREATE - follow another user. Idempotent: if the follow already exists,
// returns it instead of creating a duplicate.
export const followUser = async ({ followerId, followerName, followingId, followingName }) => {
  if (!followerId || !followingId) {
    throw new Error("followerId and followingId are both required.");
  }

  if (followerId === followingId) {
    throw new Error("You can't follow yourself.");
  }

  const followerPointer = Parse.User.createWithoutData(followerId);
  const followingPointer = Parse.User.createWithoutData(followingId);

  const existing = await new Parse.Query(Follow)
    .equalTo("follower", followerPointer)
    .equalTo("following", followingPointer)
    .first();

  if (existing) {
    return existing;
  }

  const follow = new Follow({
    follower: followerPointer,
    followerName: followerName || "Unknown user",
    following: followingPointer,
    followingName: followingName || "Unknown user",
  });

  return follow.save();
};

// DELETE - unfollow a user. No-ops if there was no existing follow.
export const unfollowUser = async (followerId, followingId) => {
  if (!followerId || !followingId) {
    throw new Error("followerId and followingId are both required.");
  }

  const followerPointer = Parse.User.createWithoutData(followerId);
  const followingPointer = Parse.User.createWithoutData(followingId);

  const existing = await new Parse.Query(Follow)
    .equalTo("follower", followerPointer)
    .equalTo("following", followingPointer)
    .first();

  if (!existing) {
    return;
  }

  return existing.destroy();
};

// READ - whether followerId currently follows followingId.
export const isFollowing = async (followerId, followingId) => {
  if (!followerId || !followingId) {
    return false;
  }

  const followerPointer = Parse.User.createWithoutData(followerId);
  const followingPointer = Parse.User.createWithoutData(followingId);

  const existing = await new Parse.Query(Follow)
    .equalTo("follower", followerPointer)
    .equalTo("following", followingPointer)
    .first();

  return Boolean(existing);
};

// READ - everyone who follows userId, newest first. Each record carries
// followerName/follower (a _User pointer whose .id is usable even though
// the full user can't be fetched).
export const getFollowers = (userId) => {
  if (!userId) {
    throw new Error("A userId is required.");
  }

  const userPointer = Parse.User.createWithoutData(userId);

  return withRetry(() =>
    new Parse.Query(Follow).equalTo("following", userPointer).descending("createdAt").find()
  );
};

// READ - everyone userId follows, newest first.
export const getFollowing = (userId) => {
  if (!userId) {
    throw new Error("A userId is required.");
  }

  const userPointer = Parse.User.createWithoutData(userId);

  return withRetry(() =>
    new Parse.Query(Follow).equalTo("follower", userPointer).descending("createdAt").find()
  );
};

// READ - follower/following counts for a profile header.
export const getFollowCounts = async (userId) => {
  if (!userId) {
    throw new Error("A userId is required.");
  }

  const userPointer = Parse.User.createWithoutData(userId);

  const [followerCount, followingCount] = await Promise.all([
    withRetry(() => new Parse.Query(Follow).equalTo("following", userPointer).count()),
    withRetry(() => new Parse.Query(Follow).equalTo("follower", userPointer).count()),
  ]);

  return { followerCount, followingCount };
};
