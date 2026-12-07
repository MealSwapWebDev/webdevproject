import Parse from "parse";

const Comment = Parse.Object.extend("Comment");

// Retries an operation once on a transient Back4App 500, same pattern used
// by getAllPosts/FollowService/MessageService.
const withRetry = async (operation) => {
  let lastError;

  for (let attempt = 0; attempt < 2; attempt += 1) {
    try {
      return await operation();
    } catch (error) {
      lastError = error;
      if (attempt === 0) {
        await new Promise((resolve) => setTimeout(resolve, 500));
      }
    }
  }

  throw lastError;
};

// CREATE - create a comment associated with a post.
export const createComment = ({
  userId, // This is the temporary userId string. In the future, we may want to get the userId from the current user session and make this a pointer to the _User class instead of a string.
  firstName,
  lastName,
  userComment,
  postId,
}) => {
  if (!postId) {
    throw new Error("A post ID is required to create a comment.");
  }

  // Creates a lightweight pointer to the post object
  const Post = Parse.Object.extend("Post");
  const post = Post.createWithoutData(postId);
  const comment = new Comment({
    userId,
    // The backend requires a non-empty firstName; an account whose _User
    // record never had one set (e.g. predates the signup form collecting
    // it) would otherwise fail every single comment attempt.
    firstName: firstName || "Anonymous",
    lastName: lastName || "",
    userComment,
    postPointer: post,
  });

  return withRetry(() => comment.save());
};


// READ - read a comment by its Parse object ID.
export const getCommentById = (id) => {
  if (!id) {
    throw new Error("A comment ID is required.");
  }

  return new Parse.Query(Comment).get(id);
};


// READ - read comments for a post, oldest first.
export const getCommentsByPostId = (postId) => {
  if (!postId) {
    throw new Error("A post ID is required.");
  }

  const Post = Parse.Object.extend("Post");
  const post = Post.createWithoutData(postId);

  return withRetry(() =>
    new Parse.Query(Comment).equalTo("postPointer", post).ascending("createdAt").find()
  );
};