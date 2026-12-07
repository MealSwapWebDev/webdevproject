import { useNavigate } from "react-router-dom";
import { Heart, MessageCircle, Repeat } from "lucide-react";
import { getCurrentUser } from "../../Services/AuthService.js";
import { Button } from "../ui/button.jsx";
import { cn } from "../../lib/utils.js";

export default function PostActions({ postId, ownerId, cookName, isLiked, onLike, onRequestSwap }) {
  const navigate = useNavigate();
  const currentUser = getCurrentUser();

  // Only offer "Message" on other people's posts that are linked to an account.
  const canMessage = Boolean(ownerId && currentUser && ownerId !== currentUser.id);

  return (
    <div className="flex w-full flex-wrap items-center gap-2">
      <Button
        type="button"
        variant="ghost"
        size="sm"
        aria-pressed={isLiked}
        onClick={() => onLike(postId)}
      >
        <Heart className={cn(isLiked && "fill-primary text-primary")} aria-hidden="true" />
        {isLiked ? "Liked" : "Like"}
      </Button>

      <div className="ml-auto flex flex-wrap gap-2">
        {canMessage && (
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => navigate(`/messages/dm/${ownerId}`, { state: { otherUserName: cookName } })}
          >
            <MessageCircle aria-hidden="true" />
            Message
          </Button>
        )}
        <Button type="button" size="sm" onClick={() => onRequestSwap(postId, cookName, ownerId)}>
          <Repeat aria-hidden="true" />
          Request Swap
        </Button>
      </div>
    </div>
  );
}
