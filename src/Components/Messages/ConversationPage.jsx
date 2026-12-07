import { useState, useEffect } from "react";
import { useParams, useLocation, Link } from "react-router-dom";
import Navbar from "../Navigation/Navbar.jsx";
import MessageThread from "./MessageThread.jsx";
import { getCurrentUser } from "../../Services/AuthService.js";
import { getUserProfile } from "../../Services/UserProfileService.js";
import ChatHeader from "./ChatHeader.jsx";
import { Button } from "../ui/button.jsx";

/**
 * A direct-message conversation with one other user (/messages/dm/:otherUserId).
 * The other person's name comes from the link that opened this page (a post's
 * cookName or the inbox), falling back to their public UserProfile row.
 */
export default function ConversationPage() {
  const { otherUserId } = useParams();
  const location = useLocation();
  const currentUser = getCurrentUser();

  const nameFromLink = location.state?.otherUserName || "";
  const isSelf = Boolean(currentUser && otherUserId === currentUser.id);

  const [profileName, setProfileName] = useState("");

  useEffect(() => {
    if (nameFromLink || isSelf || !otherUserId) {
      return undefined;
    }

    let cancelled = false;

    getUserProfile(otherUserId)
      .then((profile) => {
        if (cancelled || !profile) return;

        const fullName = `${profile.get("firstName") || ""} ${profile.get("lastName") || ""}`.trim();
        setProfileName(fullName || profile.get("username") || "");
      })
      .catch((profileError) => {
        console.error("Error loading user profile:", profileError);
      });

    return () => {
      cancelled = true;
    };
  }, [otherUserId, nameFromLink, isSelf]);

  const otherUserName = nameFromLink || profileName || "Unknown user";

  return (
    <div className="min-h-svh">
      <Navbar />

      <main className="mx-auto w-full max-w-2xl px-4 py-6 sm:px-6">
        {isSelf ? (
          <div className="flex flex-col items-center gap-4 py-16 text-center">
            <p role="alert" className="text-destructive">You can't message yourself.</p>
            <Button asChild variant="outline">
              <Link to="/messages">Back to messages</Link>
            </Button>
          </div>
        ) : (
          <>
            <h1 className="sr-only">Chat with {otherUserName}</h1>
            <MessageThread
              key={otherUserId}
              otherUserId={otherUserId}
              otherUserName={otherUserName}
              header={<ChatHeader otherUserId={otherUserId} otherUserName={otherUserName} subtitle="Direct message" />}
            />
          </>
        )}
      </main>
    </div>
  );
}
