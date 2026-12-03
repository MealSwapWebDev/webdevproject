import Parse from "parse";

const Post = Parse.Object.extend("Post");

// CREATE - create a new post
export const createPost = async ({
  userId, // In the future, we may want to get the userId from the current user session and make this a pointer to the _User class instead of a string.
  cookName,
  location,
  geoLocation, // { lat, lng } from the location picker, or null/undefined.
  mealId,
  title,
  description,
  imageUrl,
  dietaryTags,
  servingsAvailable,
  prepDate,
  transactionType,
  swapPreference,
}) => {
  if (!userId) {
    throw new Error("userId is required to create a post.");
  }

  const post = new Post({
    userId,
    cookName,
    location,
    mealId,
    title,
    description,
    imageUrl,
    dietaryTags,
    servingsAvailable,
    prepDate,
    transactionType,
    swapPreference,
  });

  if (geoLocation) {
    post.set("geoLocation", new Parse.GeoPoint(geoLocation.lat, geoLocation.lng));
  }

  return post.save();
};

// UPLOAD - upload a post image to Back4App
export const uploadPostImage = async (imageFile) => {
  if (!imageFile) {
    return "";
  }

  const parseFile = new Parse.File(imageFile.name, imageFile);
  const savedFile = await parseFile.save();

  return savedFile.url();
}


// READ - get a post by its ID
export const getPostById = (id) => {
  if (!id) {
    throw new Error("A post ID is required.");
  }

  return new Parse.Query(Post).get(id);
};

// READ - get all posts, sorted by creation date (newest first)
export const getAllPosts = async () => {
  let lastError;

  for (let attempt = 0; attempt < 2; attempt += 1) {
    try {
      return await new Parse.Query(Post)
        .descending("createdAt")
        .find();
    } catch (error) {
      lastError = error;
      if (attempt === 0) {
        await new Promise((resolve) => setTimeout(resolve, 500));
      }
    }
  }

  throw lastError;
};

// READ - read posts containing a dietary tag, newest first.
export const getMealsByTag = (tag) => {
  const query = new Parse.Query(Post).descending("createdAt");

  if (tag && tag !== "All") {
    query.equalTo("dietaryTags", tag);
  }

  return query.find();
};

// *** THIS FUNCTION IS NOT CURRENTLY USED IN THE APP, NEEDS REFACTORING WHEN FIX THE USER PROFILE ISSUE ***
// READ - read posts belonging to a UserProfile pointer, newest first.
export const getPostsByProfile = (userId) => {
  if (!userId) {
    throw new Error("userId is required.");
  }

  return new Parse.Query(Post)
    .equalTo("userId", userId) // Assuming userId is a string field in the Post class
    .descending("createdAt")
    .find();
};