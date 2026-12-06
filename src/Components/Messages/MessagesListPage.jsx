import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import Parse from "parse";
import Navbar from "../Navigation/Navbar.jsx";
import { getSwapSessionsForUserId, getOtherParticipantName } from "../../Services/SwapService.js";
import { getConversationsForUserId } from "../../Services/MessageService.js";
import { formatMessageTime } from "../../utils/formatMessageTime.js";
import "./Messages.css";

// How often the inbox re-checks for new/updated conversations.
const CONVERSATIONS_POLL_MS = 10000;

export default function MessagesListPage() {
  const [sessions, setSessions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const currentUser = Parse.User.current();
  const currentUserId = currentUser ? currentUser.id : null;

  // Direct-message conversations (separate from swap chats below).
  const [conversations, setConversations] = useState([]);
  const [conversationsLoading, setConversationsLoading] = useState(Boolean(currentUserId));
  const [conversationsError, setConversationsError] = useState("");

  useEffect(() => {
    if (!currentUserId) {
      return undefined;
    }

    let cancelled = false;

    const loadConversations = async () => {
      try {
        const data = await getConversationsForUserId(currentUserId);
        if (!cancelled) {
          setConversations(data);
          setConversationsError("");
        }
      } catch (loadError) {
        console.error("Error loading conversations:", loadError);
        if (!cancelled) {
          setConversationsError("Could not load your conversations. Please try again.");
        }
      } finally {
        if (!cancelled) setConversationsLoading(false);
      }
    };

    loadConversations();

    const intervalId = setInterval(() => {
      if (!document.hidden) {
        loadConversations();
      }
    }, CONVERSATIONS_POLL_MS);

    return () => {
      cancelled = true;
      clearInterval(intervalId);
    };
  }, [currentUserId]);

  useEffect(() => {
    const loadSessions = async () => {
      if (!currentUser) {
        setLoading(false);
        return;
      }

      try {
        setLoading(true);
        setError("");

        const data = await getSwapSessionsForUserId(currentUser.id);
        setSessions(data);
      } catch (loadError) {
        console.error("Error loading swap sessions:", loadError);
        setError("Could not load your messages. Please try again.");
      } finally {
        setLoading(false);
      }
    };

    loadSessions();
  }, [currentUser]);

  return (
    <div className="messages-list-page">
      <Navbar />
      <h1>Messages</h1>

      <section aria-labelledby="conversations-heading">
        <h2 id="conversations-heading">Conversations</h2>

        {conversationsLoading && <p>Loading your conversations...</p>}
        {conversationsError && <p role="alert">{conversationsError}</p>}

        {!conversationsLoading && !conversationsError && conversations.length === 0 && (
          <p>No conversations yet — tap "Message" on someone's post to start one.</p>
        )}

        <ul className="messages-list">
          {conversations.map((conversation) => {
            const isLastMine = conversation.lastSenderId === currentUserId;

            return (
              <li key={conversation.conversationId} className="messages-list-item conversation-list-item">
                <Link
                  to={`/messages/dm/${conversation.otherUserId}`}
                  state={{ otherUserName: conversation.otherUserName }}
                >
                  <span className="conversation-header">
                    <strong>{conversation.otherUserName}</strong>
                    <time
                      className="messages-list-status"
                      dateTime={conversation.lastAt ? conversation.lastAt.toISOString() : undefined}
                    >
                      {formatMessageTime(conversation.lastAt)}
                    </time>
                  </span>
                  <span className="conversation-preview">
                    {isLastMine ? "You: " : ""}
                    {conversation.lastText}
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      </section>

      <h2>Swap chats</h2>

      {loading && <p>Loading your swap chats...</p>}
      {error && <p role="alert">{error}</p>}

      {!loading && !error && sessions.length === 0 && (
        <p>
          No swap chats yet — request a swap on a post from the feed to start
          one.
        </p>
      )}

      <ul className="messages-list">
        {sessions.map((session) => {
          const post = session.get("post");
          const otherUserName = getOtherParticipantName(session, currentUser.id);

          return (
            <li key={session.id} className="messages-list-item">
              <Link to={`/messages/${session.id}`}>
                <strong>{otherUserName}</strong>
                {" — "}
                {post ? post.get("title") || "a meal post" : "a meal post"}
                <span className="messages-list-status">
                  {" "}
                  ({session.get("status") || "pending"})
                </span>
              </Link>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
