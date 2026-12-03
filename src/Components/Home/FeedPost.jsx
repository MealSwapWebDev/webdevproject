import PostActions from "./PostActions.jsx";
import CommentSection from "./CommentSection.jsx";

// Food post component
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
  const description = post.get("description") || "";
  const dietaryTags = post.get("dietaryTags") || [];

  return (
    <div
      className={`food-post-card${isHighlighted ? " highlighted" : ""}${isSelected ? " selected" : ""}`}
      onMouseEnter={() => onHoverPost && onHoverPost(postId)}
      onMouseLeave={() => onHoverPost && onHoverPost(null)}
    >
      <div className="cook-header">
        <div>
          <h3>{cookName}</h3>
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
        <h4>{title}</h4>
        <p>{description}</p>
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

      <CommentSection postId={postId} />
    </div>
  )
}
