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
import "./Messages.css";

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
      <div className="swap-chat-page">
        <Navbar />
        <p>Loading chat...</p>
      </div>
    );
  }

  if (error || !session) {
    return (
      <div className="swap-chat-page">
        <Navbar />
        <p role="alert">{error || "Chat not found."}</p>
        <Link to="/messages">Back to messages</Link>
      </div>
    );
  }

  const post = session.get("post");
  const otherUserName = getOtherParticipantName(session, currentUser && currentUser.id);
  const otherUserId = getOtherParticipantId(session, currentUser && currentUser.id);

  return (
    <div className="swap-chat-page">
      <Navbar />

      <Link to="/messages">&larr; Back to messages</Link>

      {/* Header + meetup map as one Card, matching the feed and post pages.
          The message thread below keeps the Messages layout. */}
      <Card className="mt-4 gap-4 text-left">
        <CardHeader>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="m-0 text-xl">Swap chat with {otherUserName}</h2>
            {post && <TransactionBadge type={post.get("transactionType")} />}
          </div>
          <CardDescription>
            About: {post ? post.get("title") || "a meal post" : "a meal post"}
          </CardDescription>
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
        <p role="alert">Messaging isn't available for this chat.</p>
      )}
    </div>
  );
}
