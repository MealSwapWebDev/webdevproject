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
  price, // Dollar amount the cook wants for the meal; only meaningful when transactionType includes selling.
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

  if (price != null && price !== "") {
    post.set("price", Number(price));
  }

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

// READ - read posts belonging to a user, newest first. Used by the profile
// grid (ProfileGrid.jsx).
export const getPostsByProfile = (userId) => {
  if (!userId) {
    throw new Error("userId is required.");
  }

  return new Parse.Query(Post)
    .equalTo("userId", userId) // Assuming userId is a string field in the Post class
    .descending("createdAt")
    .find();
};

// UPDATE - like/unlike a post. Uses Parse's atomic addUnique/remove array
// ops (rather than reading likedBy, editing it locally, and saving the
// whole array back) so two people liking the same post around the same
// time can't silently drop one of the likes.
export const likePost = (postId, userId) => {
  if (!postId || !userId) {
    throw new Error("postId and userId are both required.");
  }

  const post = Post.createWithoutData(postId);
  post.addUnique("likedBy", userId);

  return post.save();
};

export const unlikePost = (postId, userId) => {
  if (!postId || !userId) {
    throw new Error("postId and userId are both required.");
  }

  const post = Post.createWithoutData(postId);
  post.remove("likedBy", userId);

  return post.save();
};