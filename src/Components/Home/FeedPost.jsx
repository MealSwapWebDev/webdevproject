import { Link } from "react-router-dom";
import { CalendarDays, MapPin, Users } from "lucide-react";
import PostActions from "./PostActions.jsx";
import TransactionBadge from "../Shared/TransactionBadge.jsx";
import { Badge } from "../ui/badge.jsx";
import { Card, CardContent, CardFooter } from "../ui/card.jsx";
import { cn } from "../../lib/utils.js";
import { formatPrepDate } from "../../utils/formatPrepDate.js";
import { formatPrice } from "../../utils/formatPrice.js";

// Food post card for the feed. Kept compact on purpose — description and
// the comment thread live on the post detail page instead (see PostDetailPage).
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
  const prepDate = post.get("prepDate");
  const servingsAvailable = post.get("servingsAvailable");
  const transactionType = post.get("transactionType");
  const price = formatPrice(post.get("price"));

  return (
    <Card
      className={cn(
        "group gap-0 overflow-hidden py-0 transition-shadow duration-200 hover:shadow-lg",
        isHighlighted && "shadow-lg ring-2 ring-primary/40",
        isSelected && "ring-2 ring-primary"
      )}
      onMouseEnter={() => onHoverPost && onHoverPost(postId)}
      onMouseLeave={() => onHoverPost && onHoverPost(null)}
    >
      <Link to={`/post/${postId}`} className="relative block aspect-[4/3] overflow-hidden bg-muted">
        {imageUrl ? (
          <img
            src={imageUrl}
            alt={title}
            className="size-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
          />
        ) : (
          <div className="flex size-full items-center justify-center text-4xl opacity-60" aria-hidden="true">
            🍽️
          </div>
        )}
        <TransactionBadge type={transactionType} className="absolute top-3 left-3 shadow-sm" />
      </Link>

      <CardContent className="flex flex-1 flex-col gap-2 p-4">
        <div className="flex items-start justify-between gap-2">
          <Link to={`/post/${postId}`} className="hover:underline">
            <h3 className="line-clamp-1">{title}</h3>
          </Link>
          {price && <span className="shrink-0 font-semibold">{price}</span>}
        </div>

        <p className="text-sm text-muted-foreground">
          by{" "}
          {ownerId ? (
            <Link to={`/Profile/${ownerId}`} className="font-medium text-foreground hover:underline">
              {cookName}
            </Link>
          ) : (
            <span className="font-medium text-foreground">{cookName}</span>
          )}
        </p>

        <ul className="flex flex-col gap-1 text-sm text-muted-foreground">
          {location && (
            <li className="flex items-center gap-1.5">
              <MapPin className="size-4 shrink-0" aria-hidden="true" />
              <span className="line-clamp-1">{location}</span>
            </li>
          )}
          {(prepDate || servingsAvailable) && (
            <li className="flex flex-wrap items-center gap-x-3 gap-y-1">
              {prepDate && (
                <span className="flex items-center gap-1.5">
                  <CalendarDays className="size-4 shrink-0" aria-hidden="true" />
                  <span>Prepared {formatPrepDate(prepDate)}</span>
                </span>
              )}
              {servingsAvailable ? (
                <span className="flex items-center gap-1.5">
                  <Users className="size-4 shrink-0" aria-hidden="true" />
                  <span>
                    {servingsAvailable} {servingsAvailable === 1 ? "serving" : "servings"}
                  </span>
                </span>
              ) : null}
            </li>
          )}
        </ul>

        {dietaryTags.length > 0 && (
          <div className="flex flex-wrap gap-1.5">
            {dietaryTags.map((tag) => (
              <Badge key={tag} variant="outline">
                {tag}
              </Badge>
            ))}
          </div>
        )}
      </CardContent>

      <CardFooter className="border-t p-3 [.border-t]:pt-3">
        <PostActions
          postId={postId}
          ownerId={ownerId}
          cookName={cookName}
          isLiked={isLiked}
          onLike={onLike}
          onRequestSwap={onRequestSwap}
        />
      </CardFooter>
    </Card>
  );
}
