import { useState, useEffect } from "react";
import { getCommentsByPostId, createComment } from "../../Services/CommentService.js";
import { getCurrentUser } from "../../Services/AuthService.js";
import { MessagesSquare } from "lucide-react";
import { Button } from "../ui/button.jsx";
import { Input } from "../ui/input.jsx";
import { Label } from "../ui/label.jsx";

export default function CommentSection({ postId }) {
  // Local state for comments and the new comment input field
  const [comments, setComments] = useState([]);
  const [newComment, setNewComment] = useState("");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  // load comments for this specific post
  useEffect(() => {
    const loadComments = async () => {
      try {
        setLoading(true);
        setError("");

        const data = await getCommentsByPostId(postId);
        setComments(data);
      } catch (error) {
        console.error("Error loading comments:", error);
        setError("Could not load comments.");
      } finally {
        setLoading(false);
      }
    };

    loadComments();
  }, [postId]);

  // Handle typing in the comment box (Student A User Input)
  const handleInput = (e) => {
    setNewComment(e.target.value);
  };

  // Add new comment on form submit
  const handleSubmit = async (e) => {
    e.preventDefault();

    const text = newComment.trim();
    if (!text || submitting) return;

    const currentUser = getCurrentUser();
    if (!currentUser) {
      setError("You must be logged in to comment.");
      return;
    }

    setSubmitting(true);

    try {
      setError("");
      const savedComment = await createComment({
        userId: currentUser.id,
        // Fall back to username (then createComment's own "Anonymous"
        // default) for accounts whose _User record has no firstName set.
        firstName: currentUser.get("firstName") || currentUser.get("username") || "",
        lastName: currentUser.get("lastName") || "",
        userComment: text,
        postId: postId,
      });

      setComments((previousComments) => [
        ...previousComments,
        savedComment,
      ]);

      setNewComment("");
    } catch (error) {
      console.error("Error saving comment:", error);
      setError("Could not post your comment. Please try again.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section className="grid gap-4" aria-labelledby="comments-heading">
      <h2 id="comments-heading" className="flex items-center gap-2 text-lg">
        <MessagesSquare className="size-5 text-primary" aria-hidden="true" />
        Discussion
      </h2>

      {loading && <p className="text-sm text-muted-foreground">Loading comments...</p>}

      {error && (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      )}

      {!loading && !error && comments.length === 0 && (
        <p className="text-sm text-muted-foreground">No comments yet. Ask the cook a question!</p>
      )}

      {comments.length > 0 && (
        <ul className="grid gap-3">
          {comments.map((comment) => {
            const firstName = comment.get("firstName") || "";
            const lastName = comment.get("lastName") || "";
            const author = `${firstName} ${lastName}`.trim() || "Anonymous";

            return (
              <li key={comment.id} className="rounded-lg bg-muted px-3 py-2 text-sm">
                <strong className="block font-semibold">{author}</strong>
                <span className="text-foreground/90">{comment.get("userComment")}</span>
              </li>
            );
          })}
        </ul>
      )}

      <form onSubmit={handleSubmit} className="flex gap-2">
        <Label htmlFor="comment-input" className="sr-only">
          Add a comment
        </Label>
        <Input
          id="comment-input"
          type="text"
          value={newComment}
          onChange={handleInput}
          placeholder="Ask a question or leave a note..."
          disabled={submitting}
        />
        <Button type="submit" disabled={!newComment.trim() || submitting}>
          {submitting ? "Posting..." : "Post"}
        </Button>
      </form>
    </section>
  )
}