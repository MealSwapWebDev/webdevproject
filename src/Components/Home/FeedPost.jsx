import { Link } from "react-router-dom";
import PostActions from "./PostActions.jsx";

// Food post component. Kept minimal on purpose — description and the
// comment thread live on the post detail page instead (see PostDetailPage).
export default function FeedPost({
  post,
  onRequestSwap,
  onLike,
  isLiked,
  isHighlighted,
  onHoverPost,
  isSelected,
}) {
  const postId = post.id;
  const ownerId = post.get("userId") || null;
  const cookName = post.get("cookName") || "Unknown cook";
  const location = post.get("location") || "";
  const imageUrl = post.get("imageUrl") || null;
  const title = post.get("title") || "Untitled meal";
  const dietaryTags = post.get("dietaryTags") || [];

  return (
    <div
      className={`food-post-card${isHighlighted ? " highlighted" : ""}${isSelected ? " selected" : ""}`}
      onMouseEnter={() => onHoverPost && onHoverPost(postId)}
      onMouseLeave={() => onHoverPost && onHoverPost(null)}
    >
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

      <Link to={`/post/${postId}`} className="meal-image-frame">
        {imageUrl ? (
          <img src={imageUrl} alt={title} className="meal-image" />
        ) : (
          <div className="meal-image-placeholder" aria-hidden="true">🍽️</div>
        )}
      </Link>

      <div className="card-content">
        <Link to={`/post/${postId}`} className="card-title-link">
          <h4>{title}</h4>
        </Link>

        <div className="tags">
          {dietaryTags.map(
            (tag) => (
              <span key={tag} className="tag-pill">{tag}</span>
            )
          )}
        </div>
      </div>

      <PostActions
        postId={postId}
        ownerId={ownerId}
        cookName={cookName}
        isLiked={isLiked}
        onLike={onLike}
        onRequestSwap={onRequestSwap}
      />
    </div>
  )
}
