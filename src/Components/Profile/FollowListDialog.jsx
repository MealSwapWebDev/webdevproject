import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { getFollowers, getFollowing } from "../../Services/FollowService.js";
import UserAvatar from "../Shared/UserAvatar.jsx";
import { Loader2 } from "lucide-react";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "../ui/dialog.jsx";

// Shows who follows userId ("followers") or who userId follows
// ("following"), each linking through to that person's profile.
export default function FollowListDialog({ userId, mode, open, onOpenChange }) {
  const [entries, setEntries] = useState([]);
  const [loading, setLoading] = useState(true);

  /* eslint-disable react-hooks/set-state-in-effect */
  useEffect(() => {
    if (!open || !userId) return;

    let cancelled = false;
    setLoading(true);

    const load = async () => {
      try {
        const records = mode === "followers" ? await getFollowers(userId) : await getFollowing(userId);
        if (cancelled) return;

        const mapped = records
          .map((record) => ({
            id: record.id,
            userId: mode === "followers" ? record.get("follower")?.id : record.get("following")?.id,
            name: mode === "followers" ? record.get("followerName") : record.get("followingName"),
          }))
          .filter((entry) => entry.userId);

        setEntries(mapped);
      } catch (error) {
        console.error(`Error loading ${mode}:`, error);
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    load();

    return () => {
      cancelled = true;
    };
  }, [open, userId, mode]);
  /* eslint-enable react-hooks/set-state-in-effect */

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>{mode === "followers" ? "Followers" : "Following"}</DialogTitle>
        </DialogHeader>

        {loading ? (
          <p className="flex items-center gap-2 py-6 text-muted-foreground">
            <Loader2 className="size-4 animate-spin" aria-hidden="true" />
            Loading...
          </p>
        ) : entries.length === 0 ? (
          <p className="py-6 text-sm text-muted-foreground">
            {mode === "followers" ? "No followers yet." : "Not following anyone yet."}
          </p>
        ) : (
          <ul className="grid max-h-80 gap-1 overflow-y-auto">
            {entries.map((entry) => (
              <li key={entry.id}>
                <Link
                  to={`/Profile/${entry.userId}`}
                  onClick={() => onOpenChange(false)}
                  className="flex items-center gap-3 rounded-lg p-2 hover:bg-muted"
                >
                  <UserAvatar name={entry.name} size="sm" />
                  <span className="font-medium">{entry.name}</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </DialogContent>
    </Dialog>
  );
}
