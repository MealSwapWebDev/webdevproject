import FeedPost from "./FeedPost.jsx";

export default function FeedList({
  meals,
  likes,
  onLike,
  onRequestSwap,
  hoveredPostId,
  onHoverPost,
  selectedPostId,
  emptyMessage = "No meals match your filters right now.",
}) {
  if (meals.length === 0) {
    return (
      <p className="rounded-xl border border-dashed bg-card p-10 text-center text-muted-foreground">
        {emptyMessage}
      </p>
    );
  }

  return (
    <div className="grid grid-cols-1 gap-6 min-[600px]:grid-cols-2 2xl:grid-cols-3">
      {meals.map((post) => {
        const postId = post.id;
        const isLiked = likes.includes(postId);

        return (
          <FeedPost
            key={postId}
            post={post}
            isLiked={isLiked}
            onLike={onLike}
            onRequestSwap={onRequestSwap}
            isHighlighted={hoveredPostId === postId}
            onHoverPost={onHoverPost}
            isSelected={selectedPostId === postId}
          />
        )
      })}
    </div>
  );
}