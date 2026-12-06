import { useNavigate } from "react-router-dom";
import { getCurrentUser } from "../../Services/AuthService.js";

export default function PostActions({ postId, ownerId, cookName, isLiked, onLike, onRequestSwap }) {
  const navigate = useNavigate();
  const currentUser = getCurrentUser();

  // Only offer "Message" on other people's posts that are linked to an account.
  const canMessage = Boolean(ownerId && currentUser && ownerId !== currentUser.id);

  return (
  <div className="post-actions">
    <button
      className={`like-btn ${isLiked ? "liked" : ""}`}
      onClick={() => onLike(postId)}
    >
      {isLiked ? '❤️ Liked' : '🤍 Like'}
    </button>
    <button
      className="swap-btn"
      onClick={() => onRequestSwap(postId, cookName, ownerId)}
    >
      Request Swap 🔄
    </button>
    {canMessage && (
      <button
        type="button"
        className="message-btn"
        onClick={() => navigate(`/messages/dm/${ownerId}`, { state: { otherUserName: cookName } })}
      >
        Message 💬
      </button>
    )}
  </div>
  )
}
