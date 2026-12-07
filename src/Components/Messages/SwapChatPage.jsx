import { useState, useEffect, useCallback } from "react";
import { useParams, Link } from "react-router-dom";
import Parse from "parse";
import Navbar from "../Navigation/Navbar.jsx";
import SwapMap from "../Map/SwapMap.jsx";
import MessageThread from "./MessageThread.jsx";
import TransactionBadge from "../Shared/TransactionBadge.jsx";
import { Card, CardContent, CardDescription, CardHeader } from "../ui/card.jsx";
import {
  getSwapSessionById,
  confirmMeetup,
  getOtherParticipantName,
  getOtherParticipantId,
} from "../../Services/SwapService.js";
import { setUserLocation, getUserLocationByUserId } from "../../Services/LocationService.js";
import ChatHeader from "./ChatHeader.jsx";
import { Loader2, MapPin } from "lucide-react";
import { Button } from "../ui/button.jsx";

export default function SwapChatPage() {
  const { swapId } = useParams();

  const [session, setSession] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  // Local location state so the map updates instantly without a full reload
  // after dragging a pin.
  const [myLocation, setMyLocationState] = useState(null);
  const [otherLocation, setOtherLocation] = useState(null);
  const [meetup, setMeetup] = useState(null);

  const currentUser = Parse.User.current();

  useEffect(() => {
    const loadSession = async () => {
      try {
        setLoading(true);
        setError("");

        const data = await getSwapSessionById(swapId);
        setSession(data);

        const otherUserId = getOtherParticipantId(data, currentUser && currentUser.id);

        const [mine, theirs] = await Promise.all([
          currentUser ? getUserLocationByUserId(currentUser.id) : null,
          otherUserId ? getUserLocationByUserId(otherUserId) : null,
        ]);
        setMyLocationState(mine);
        setOtherLocation(theirs);

        const meetupLat = data.get("meetupLat");
        const meetupLng = data.get("meetupLng");
        if (meetupLat != null && meetupLng != null) {
          setMeetup({ lat: meetupLat, lng: meetupLng });
        }
      } catch (loadError) {
        console.error("Error loading swap session:", loadError);
        setError("Could not load this chat. It may not exist, or you may not have access to it.");
      } finally {
        setLoading(false);
      }
    };

    loadSession();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [swapId]);

  const handleSetMyLocation = useCallback(
    async (lat, lng) => {
      setMyLocationState({ lat, lng }); // optimistic UI update

      try {
        if (currentUser) {
          await setUserLocation(currentUser.id, lat, lng);
        }
      } catch (saveError) {
        console.error("Error saving location:", saveError);
        setError("Could not save your location. Please try again.");
      }
    },
    [currentUser]
  );

  const handleConfirmMeetup = useCallback(
    async (lat, lng) => {
      setMeetup({ lat, lng }); // optimistic UI update

      try {
        await confirmMeetup(swapId, { lat, lng });
      } catch (saveError) {
        console.error("Error saving meetup spot:", saveError);
        setError("Could not save the meetup spot. Please try again.");
      }
    },
    [swapId]
  );

  if (loading) {
    return (
      <div className="min-h-svh">
        <Navbar />
        <p className="flex items-center justify-center gap-2 py-24 text-muted-foreground">
          <Loader2 className="size-5 animate-spin" aria-hidden="true" />
          Loading chat...
        </p>
      </div>
    );
  }

  if (error || !session) {
    return (
      <div className="min-h-svh">
        <Navbar />
        <div className="mx-auto flex max-w-md flex-col items-center gap-4 py-24 text-center">
          <p role="alert" className="text-destructive">{error || "Chat not found."}</p>
          <Button asChild variant="outline">
            <Link to="/messages">Back to messages</Link>
          </Button>
        </div>
      </div>
    );
  }

  const post = session.get("post");
  const otherUserName = getOtherParticipantName(session, currentUser && currentUser.id);
  const otherUserId = getOtherParticipantId(session, currentUser && currentUser.id);
  const postTitle = post ? post.get("title") || "a meal post" : "a meal post";

  return (
    <div className="min-h-svh">
      <Navbar />

      <main className="mx-auto grid w-full max-w-3xl gap-4 px-4 py-6 sm:px-6">
        <h1 className="sr-only">Swap chat with {otherUserName}</h1>

        <div className="rounded-xl border bg-card px-4 py-3 shadow-sm">
          <ChatHeader
            otherUserId={otherUserId}
            otherUserName={otherUserName}
            subtitle={`Swap chat · ${postTitle}`}
            action={post && <TransactionBadge type={post.get("transactionType")} />}
          />
        </div>

        <Card className="gap-4">
          <CardHeader>
            <h2 className="flex items-center gap-2 text-base">
              <MapPin className="size-4 text-primary" aria-hidden="true" />
              Meetup spot
            </h2>
            <CardDescription>About: {postTitle}</CardDescription>
          </CardHeader>

          <CardContent>
            <SwapMap
              myLocation={myLocation}
              otherUserName={otherUserName}
              otherLocation={otherLocation}
              meetup={meetup}
              onSetMyLocation={handleSetMyLocation}
              onConfirmMeetup={handleConfirmMeetup}
            />
          </CardContent>
        </Card>

        {/* Same thread as the two users' direct messages (/messages/dm/:otherUserId). */}
        {otherUserId ? (
          <MessageThread key={otherUserId} otherUserId={otherUserId} otherUserName={otherUserName} />
        ) : (
          <p role="alert" className="text-sm text-destructive">Messaging isn't available for this chat.</p>
        )}
      </main>
    </div>
  );
}
