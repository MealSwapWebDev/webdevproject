import { useState, useEffect } from "react";
import { useParams, Link, useNavigate } from "react-router-dom";
import Parse from "parse";
import { getPostById } from "../../Services/PostService.js";
import { createOrGetSwapSession } from "../../Services/SwapService.js";
import Navbar from "../Navigation/Navbar.jsx";
import PostActions from "../Home/PostActions.jsx";
import CommentSection from "../Home/CommentSection.jsx";
import "../Home/Feed.css";
import "./PostDetail.css";

// The full single-post page: everything that doesn't fit on the
// minimalistic feed card (description, extra details, comments) lives here.
export default function PostDetailPage() {
  const { postId } = useParams();
  const navigate = useNavigate();

  const [post, setPost] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [isLiked, setIsLiked] = useState(false);

  useEffect(() => {
    let cancelled = false;

    const loadPost = async () => {
      setLoading(true);
      setError("");

      try {
        const data = await getPostById(postId);
        if (!cancelled) setPost(data);
      } catch (loadError) {
        console.error("Error loading post:", loadError);
        if (!cancelled) setError("Could not load this post.");
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    loadPost();

    return () => {
      cancelled = true;
    };
  }, [postId]);

  const handleLike = () => setIsLiked((prev) => !prev);

  // Same swap-request flow as the feed (Home.jsx's handleSwapRequest).
  const handleRequestSwap = async (id, cookName, ownerId) => {
    const currentUser = Parse.User.current();

    if (!currentUser) {
      alert("Please log in to request a swap.");
      return;
    }

    if (!ownerId) {
      alert(`Sorry, ${cookName}'s post isn't linked to a user account yet, so a swap chat can't be started.`);
      return;
    }

    if (ownerId === currentUser.id) {
      alert("You can't request a swap on your own post.");
      return;
    }

    try {
      const session = await createOrGetSwapSession({
        postId: id,
        requesterId: currentUser.id,
        requesterName: currentUser.get("firstName") || currentUser.get("username") || "A user",
        ownerId,
        ownerName: cookName,
      });
      navigate(`/messages/${session.id}`);
    } catch (swapError) {
      console.error("Error starting swap chat:", swapError);
      alert("Could not start a swap chat. Please try again.");
    }
  };

  if (loading) {
    return (
      <div className="post-detail-page">
        <Navbar />
        <p>Loading post...</p>
      </div>
    );
  }

  if (error || !post) {
    return (
      <div className="post-detail-page">
        <Navbar />
        <p role="alert">{error || "Post not found."}</p>
        <Link to="/">Back to feed</Link>
      </div>
    );
  }

  const ownerId = post.get("userId") || null;
  const cookName = post.get("cookName") || "Unknown cook";
  const location = post.get("location") || "";
  const imageUrl = post.get("imageUrl") || null;
  const title = post.get("title") || "Untitled meal";
  const description = post.get("description") || "";
  const dietaryTags = post.get("dietaryTags") || [];
  const servingsAvailable = post.get("servingsAvailable");
  const prepDate = post.get("prepDate");
  const transactionType = post.get("transactionType");
  const swapPreference = post.get("swapPreference");

  return (
    <div className="post-detail-page">
      <Navbar />

      <Link to="/" className="back-link">← Back to feed</Link>

      <div className="post-detail-card">
        <div className="cook-header">
          <div>
            {ownerId ? (
              <Link to={`/Profile/${ownerId}`}><h3>{cookName}</h3></Link>
            ) : (
              <h3>{cookName}</h3>
            )}
            <span className="location">{location}</span>
          </div>
        </div>

        <div className="meal-image-frame">
          {imageUrl ? (
            <img src={imageUrl} alt={title} className="meal-image" />
          ) : (
            <div className="meal-image-placeholder" aria-hidden="true">🍽️</div>
          )}
        </div>

        <div className="card-content">
          <h2>{title}</h2>
          {description && <p>{description}</p>}

          <div className="tags">
            {dietaryTags.map((tag) => (
              <span key={tag} className="tag-pill">{tag}</span>
            ))}
          </div>

          <dl className="post-detail-meta">
            {servingsAvailable != null && servingsAvailable !== "" && (
              <>
                <dt>Servings available</dt>
                <dd>{servingsAvailable}</dd>
              </>
            )}
            {prepDate && (
              <>
                <dt>Prepared on</dt>
                <dd>{prepDate}</dd>
              </>
            )}
            {transactionType && (
              <>
                <dt>Transaction type</dt>
                <dd>{transactionType}</dd>
              </>
            )}
            {swapPreference && (
              <>
                <dt>Looking to swap for</dt>
                <dd>{swapPreference}</dd>
              </>
            )}
          </dl>
        </div>

        <PostActions
          postId={post.id}
          ownerId={ownerId}
          cookName={cookName}
          isLiked={isLiked}
          onLike={handleLike}
          onRequestSwap={handleRequestSwap}
        />

        <CommentSection postId={post.id} />
      </div>
    </div>
  );
}
