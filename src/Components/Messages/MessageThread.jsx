import { useState, useEffect, useRef } from "react";
import { getCurrentUser } from "../../Services/AuthService.js";
import {
  getConversationId,
  getUserDisplayName,
  getMessagesByConversationId,
  markConversationRead,
  sendMessage,
} from "../../Services/MessageService.js";
import { formatMessageTime } from "../../utils/formatMessageTime.js";
import { Input } from "../ui/input.jsx";
import { Button } from "../ui/button.jsx";
import UserAvatar from "../Shared/UserAvatar.jsx";
import { Loader2, SendHorizontal } from "lucide-react";
import { cn } from "../../lib/utils.js";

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
 * `header` (optional) renders as the top bar of the chat card.
 */
export default function MessageThread({ otherUserId, otherUserName, header }) {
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
          // Opening (or already having open) this thread counts as reading
          // everything fetched so far.
          markConversationRead(currentUserId, conversationId).catch((readError) => {
            console.error("Error marking conversation read:", readError);
          });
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
  }, [conversationId, currentUserId]);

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
    return (
      <p role="alert" className="text-sm text-destructive">
        You must be logged in to send messages.
      </p>
    );
  }

  return (
    <section
      className="flex flex-col overflow-hidden rounded-xl border bg-card text-left shadow-sm"
      aria-label={`Conversation with ${otherUserName}`}
    >
      {header && <div className="border-b px-4 py-3">{header}</div>}

      <div className="relative flex h-[min(60svh,560px)] flex-col">
        {error && (
          <p role="alert" className="mx-4 mt-3 rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive">
            {error}
          </p>
        )}

        {loading && (
          <p className="flex flex-1 items-center justify-center gap-2 text-sm text-muted-foreground">
            <Loader2 className="size-4 animate-spin" aria-hidden="true" />
            Loading messages...
          </p>
        )}

        {!loading && messages.length === 0 && !error && (
          <div className="flex flex-1 flex-col items-center justify-center gap-3 p-6 text-center">
            <UserAvatar name={otherUserName} size="lg" />
            <p className="font-semibold">{otherUserName}</p>
            <p className="text-sm text-muted-foreground">No messages yet — say hi!</p>
          </div>
        )}

        {messages.length > 0 && (
          <ul className="flex flex-1 flex-col gap-1 overflow-y-auto px-4 py-4" ref={listRef} aria-live="polite">
            {messages.map((message, index) => {
              const isMine = message.senderId === currentUserId;
              // Instagram-style grouping: the avatar and timestamp show only
              // on the last message of a run from the same sender.
              const next = messages[index + 1];
              const isLastInRun = !next || next.senderId !== message.senderId;

              return (
                <li
                  key={message.id}
                  className={cn(
                    "flex items-end gap-2",
                    isMine ? "justify-end" : "justify-start",
                    isLastInRun && "mb-2"
                  )}
                >
                  {!isMine && (
                    <span className="w-7 shrink-0">
                      {isLastInRun && <UserAvatar name={otherUserName} size="sm" />}
                    </span>
                  )}

                  <div className={cn("flex max-w-[75%] flex-col", isMine ? "items-end" : "items-start")}>
                    <span className="sr-only">{isMine ? "You" : otherUserName}: </span>
                    <p
                      className={cn(
                        "rounded-3xl px-4 py-2 text-sm break-words whitespace-pre-wrap",
                        isMine ? "bg-primary text-primary-foreground" : "bg-muted text-foreground",
                        message.pending && "opacity-60"
                      )}
                    >
                      {message.text}
                    </p>
                    {(isLastInRun || message.pending) && (
                      <span className="mt-1 px-2 text-[0.7rem] text-muted-foreground">
                        {message.pending ? "Sending..." : formatMessageTime(message.createdAt)}
                      </span>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      <form className="border-t p-3" onSubmit={handleSubmit}>
        <div className="flex items-center gap-2 rounded-full border bg-background py-1 pr-1 pl-4 focus-within:border-ring focus-within:ring-[3px] focus-within:ring-ring/50">
          <label htmlFor="message-input" className="sr-only">
            Message {otherUserName}
          </label>
          <Input
            id="message-input"
            type="text"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            placeholder="Message..."
            autoComplete="off"
            maxLength={2000}
            className="h-9 border-0 bg-transparent px-0 shadow-none focus-visible:ring-0"
          />
          <Button
            type="submit"
            size="icon"
            className="shrink-0 rounded-full"
            disabled={sending || !draft.trim()}
            aria-label={sending ? "Sending message" : "Send message"}
          >
            {sending ? (
              <Loader2 className="animate-spin" aria-hidden="true" />
            ) : (
              <SendHorizontal aria-hidden="true" />
            )}
          </Button>
        </div>

        {sendError && (
          <p role="alert" className="mt-2 px-2 text-sm text-destructive">
            {sendError}
          </p>
        )}
      </form>
    </section>
  );
}
