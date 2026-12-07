import Parse from "parse";

const UserProfile = Parse.Object.extend("UserProfile");

// This backend's _User class permissions don't let one user read another
// user's record at all (see SwapService.js), so a user's displayable info
// (name, bio, avatar) lives on a separate, publicly-readable UserProfile
// row instead, one per _User. Row creation is handled by ensureUserProfile,
// called right after signup and defensively on login (see AuthService.js)
// so every account has one — there's no Cloud Code afterSave hook on this
// backend to do it automatically.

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

// CREATE - make sure the given (logged-in) _User has a UserProfile row,
// seeded from their own _User fields. No-ops if one already exists.
export const ensureUserProfile = async (user) => {
  if (!user) {
    throw new Error("A user is required.");
  }

  const userPointer = Parse.User.createWithoutData(user.id);

  const existing = await new Parse.Query(UserProfile)
    .equalTo("user", userPointer)
    .ascending("createdAt")
    .first();

  if (existing) {
    return existing;
  }

  const profile = new UserProfile({
    user: userPointer,
    firstName: user.get("firstName") || "",
    lastName: user.get("lastName") || "",
    username: user.get("username") || "",
    bio: "",
    avatarUrl: "",
  });

  await profile.save();

  // Same race as SwapService's createOrGetSwapSession: two near-simultaneous
  // calls (e.g. both login and a mounted ProfileHeader self-healing at once)
  // can both miss the "existing" check above and each create a row. Re-check
  // after saving and keep only the oldest.
  const allForUser = await new Parse.Query(UserProfile)
    .equalTo("user", userPointer)
    .ascending("createdAt")
    .find();

  if (allForUser.length <= 1) {
    return profile;
  }

  const [winner, ...duplicates] = allForUser;
  await Promise.all(
    duplicates
      .filter((duplicate) => duplicate.id !== winner.id)
      .map((duplicate) => duplicate.destroy().catch(() => {}))
  );

  return winner;
};

// READ - the public profile for any userId, not just the current session's
// own user.
export const getUserProfile = (userId) => {
  if (!userId) {
    throw new Error("A userId is required.");
  }

  const userPointer = Parse.User.createWithoutData(userId);

  return withRetry(() =>
    new Parse.Query(UserProfile).equalTo("user", userPointer).ascending("createdAt").first()
  );
};

// UPDATE - the current user editing their own bio/avatar/name.
export const updateUserProfile = async (userId, { firstName, lastName, bio, avatarUrl } = {}) => {
  if (!userId) {
    throw new Error("A userId is required.");
  }

  const userPointer = Parse.User.createWithoutData(userId);
  const profile = await new Parse.Query(UserProfile)
    .equalTo("user", userPointer)
    .ascending("createdAt")
    .first();

  if (!profile) {
    throw new Error("No profile found for this user.");
  }

  if (firstName !== undefined) profile.set("firstName", firstName);
  if (lastName !== undefined) profile.set("lastName", lastName);
  if (bio !== undefined) profile.set("bio", bio);
  if (avatarUrl !== undefined) profile.set("avatarUrl", avatarUrl);

  return profile.save();
};

// UPLOAD - a profile picture, same pattern as uploadPostImage in PostService.
export const uploadProfilePicture = async (imageFile) => {
  if (!imageFile) {
    return "";
  }

  const parseFile = new Parse.File(imageFile.name, imageFile);
  const savedFile = await parseFile.save();

  return savedFile.url();
};
