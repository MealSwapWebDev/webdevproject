import { useState, useEffect, useRef } from "react";
import { getCurrentUser } from "../../Services/AuthService.js";
import {
  getConversationId,
  getUserDisplayName,
  getMessagesByConversationId,
  sendMessage,
} from "../../Services/MessageService.js";
import { formatMessageTime } from "../../utils/formatMessageTime.js";
import { Input } from "../ui/input.jsx";
import { Button } from "../ui/button.jsx";
import "./Messages.css";

// How often to check for new messages from the other user. Polling (rather
// than Parse LiveQuery) because LiveQuery needs extra Back4App server setup.
const POLL_INTERVAL_MS = 4000;

// Parse objects -> plain objects, so optimistic "pending" messages and saved
// ones can live in the same list.
const toViewMessage = (message) => ({
  id: message.id,
  senderId: message.get("senderId"),
  text: message.get("text") || "",
  createdAt: message.createdAt,
  pending: false,
});

// Merge by id (incoming wins), oldest first.
const mergeMessages = (existing, incoming) => {
  const byId = new Map(existing.map((message) => [message.id, message]));
  incoming.forEach((message) => byId.set(message.id, message));

  return Array.from(byId.values()).sort((a, b) => a.createdAt - b.createdAt);
};

/**
 * The live message thread + composer between the current user and another
 * user. Used by ConversationPage and SwapChatPage. Parents should pass
 * key={otherUserId} so switching conversations starts from a fresh state.
 */
export default function MessageThread({ otherUserId, otherUserName }) {
  const currentUser = getCurrentUser();
  const currentUserId = currentUser ? currentUser.id : null;
  const conversationId =
    currentUserId && otherUserId ? getConversationId(currentUserId, otherUserId) : null;

  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [draft, setDraft] = useState("");
  const [sending, setSending] = useState(false);
  const [sendError, setSendError] = useState("");

  const listRef = useRef(null);
  // createdAt of the newest message fetched from the server; polling only
  // asks for messages after it.
  const latestAtRef = useRef(null);

  // Initial load + polling for new messages.
  useEffect(() => {
    if (!conversationId) {
      return undefined;
    }

    let cancelled = false;
    // Per-effect (not a ref) so React StrictMode's mount -> cleanup -> mount
    // in dev doesn't make the second run skip its initial load.
    let fetching = false;

    const fetchNewMessages = async (isInitialLoad) => {
      if (fetching) return;
      fetching = true;

      try {
        const results = await getMessagesByConversationId(conversationId, latestAtRef.current);
        if (cancelled) return;

        if (results.length > 0) {
          latestAtRef.current = results[results.length - 1].createdAt;
          setMessages((prev) => mergeMessages(prev, results.map(toViewMessage)));
        }
        setError("");
      } catch (loadError) {
        console.error("Error loading messages:", loadError);
        if (!cancelled) {
          // Keep whatever is already on screen; just flag the problem.
          setError(
            isInitialLoad
              ? "Could not load messages. Please try again."
              : "Having trouble checking for new messages..."
          );
        }
      } finally {
        fetching = false;
        if (!cancelled && isInitialLoad) setLoading(false);
      }
    };

    fetchNewMessages(true);

    const intervalId = setInterval(() => {
      if (!document.hidden) {
        fetchNewMessages(false);
      }
    }, POLL_INTERVAL_MS);

    return () => {
      cancelled = true;
      clearInterval(intervalId);
    };
  }, [conversationId]);

  // Keep the newest message in view.
  useEffect(() => {
    if (listRef.current) {
      listRef.current.scrollTop = listRef.current.scrollHeight;
    }
  }, [messages.length]);

  const handleSubmit = async (e) => {
    e.preventDefault();

    const text = draft.trim();
    if (!text || sending || !conversationId) return;

    setSending(true);
    setSendError("");

    // Show the message right away; swap in the saved one when it comes back.
    const tempId = `pending-${Date.now()}`;
    setMessages((prev) => [
      ...prev,
      { id: tempId, senderId: currentUserId, text, createdAt: new Date(), pending: true },
    ]);
    setDraft("");

    try {
      const saved = await sendMessage({
        senderId: currentUserId,
        senderName: getUserDisplayName(currentUser),
        receiverId: otherUserId,
        receiverName: otherUserName,
        text,
      });

      setMessages((prev) =>
        mergeMessages(prev.filter((message) => message.id !== tempId), [toViewMessage(saved)])
      );
    } catch (saveError) {
      console.error("Error sending message:", saveError);
      setMessages((prev) => prev.filter((message) => message.id !== tempId));
      setDraft(text);
      setSendError("Could not send your message. Please try again.");
    } finally {
      setSending(false);
    }
  };

  if (!conversationId) {
    return <p role="alert">You must be logged in to send messages.</p>;
  }

  return (
    <section className="message-thread" aria-label={`Conversation with ${otherUserName}`}>
      {loading && <p>Loading messages...</p>}
      {error && <p role="alert">{error}</p>}

      {!loading && messages.length === 0 && !error && (
        <p className="message-empty">No messages yet — say hi!</p>
      )}

      {messages.length > 0 && (
        <ul className="message-list" ref={listRef} aria-live="polite">
          {messages.map((message) => {
            const isMine = message.senderId === currentUserId;

            return (
              <li
                key={message.id}
                className={`message-bubble ${isMine ? "mine" : "theirs"}${message.pending ? " pending" : ""}`}
              >
                <span className="visually-hidden">{isMine ? "You" : otherUserName}: </span>
                <p className="message-text">{message.text}</p>
                <span className="message-meta">
                  {message.pending ? "Sending..." : formatMessageTime(message.createdAt)}
                </span>
              </li>
            );
          })}
        </ul>
      )}

      <form className="message-composer" onSubmit={handleSubmit}>
        <label htmlFor="message-input" className="visually-hidden">
          Message {otherUserName}
        </label>
        <Input
          id="message-input"
          type="text"
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder="Type a message..."
          autoComplete="off"
          maxLength={2000}
        />
        <Button type="submit" disabled={sending || !draft.trim()}>
          {sending ? "Sending..." : "Send"}
        </Button>
      </form>

      {sendError && <p role="alert">{sendError}</p>}
    </section>
  );
}
