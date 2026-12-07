import { Link } from "react-router-dom";
import { ChevronLeft } from "lucide-react";
import UserAvatar from "../Shared/UserAvatar.jsx";
import { Button } from "../ui/button.jsx";

/**
 * Instagram-style top bar for a chat card: back to the inbox, the other
 * person's avatar + name (linking to their profile), an optional subtitle,
 * and an optional element on the right (e.g. a transaction badge).
 */
export default function ChatHeader({ otherUserId, otherUserName, subtitle, action }) {
  const nameContent = (
    <>
      <UserAvatar name={otherUserName} />
      <span className="grid min-w-0">
        <span className="truncate font-semibold">{otherUserName}</span>
        {subtitle && <span className="truncate text-xs text-muted-foreground">{subtitle}</span>}
      </span>
    </>
  );

  return (
    <div className="flex items-center gap-2">
      <Button asChild variant="ghost" size="icon" className="-ml-2 shrink-0 rounded-full">
        <Link to="/messages" aria-label="Back to messages">
          <ChevronLeft aria-hidden="true" />
        </Link>
      </Button>

      {otherUserId ? (
        <Link to={`/Profile/${otherUserId}`} className="flex min-w-0 flex-1 items-center gap-3 hover:opacity-80">
          {nameContent}
        </Link>
      ) : (
        <div className="flex min-w-0 flex-1 items-center gap-3">{nameContent}</div>
      )}

      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}
