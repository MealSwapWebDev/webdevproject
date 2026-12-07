import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import Parse from "parse";
import Navbar from "../Navigation/Navbar.jsx";
import { getSwapSessionsForUserId, getOtherParticipantName, getOtherParticipantId } from "../../Services/SwapService.js";
import { getConversationId, getConversationsForUserId, getUnreadConversationIds } from "../../Services/MessageService.js";
import { formatMessageTime } from "../../utils/formatMessageTime.js";
import { cn } from "../../lib/utils.js";
import UserAvatar from "../Shared/UserAvatar.jsx";
import { Badge } from "../ui/badge.jsx";
import { ChevronRight, Loader2, MessageCircle, Repeat } from "lucide-react";

// How often the inbox re-checks for new/updated conversations.
const CONVERSATIONS_POLL_MS = 10000;

// Rounded card row shared by conversations and swap chats (same look as the
// feed's post cards).
const ROW_CLASS =
  "flex items-center gap-3 rounded-xl border bg-card p-3 shadow-sm transition-[background-color,box-shadow] hover:bg-accent/60 hover:shadow-md focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-none";

const SECTION_HEADING_CLASS = "text-xs font-semibold tracking-wide text-muted-foreground uppercase";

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

  // conversationIds (shared by DM conversations and swap chats — see
  // getConversationId) that have a message newer than the user last read.
  const [unreadIds, setUnreadIds] = useState(new Set());

  useEffect(() => {
    if (!currentUserId) {
      return undefined;
    }

    let cancelled = false;

    const loadConversations = async () => {
      try {
        const [data, unread] = await Promise.all([
          getConversationsForUserId(currentUserId),
          getUnreadConversationIds(currentUserId),
        ]);
        if (!cancelled) {
          setConversations(data);
          setUnreadIds(unread);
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
    <div className="min-h-svh">
      <Navbar />

      <main className="mx-auto grid w-full max-w-2xl gap-8 px-4 py-6 sm:px-6">
        <h1>Messages</h1>

        <section className="grid gap-3" aria-labelledby="conversations-heading">
          <h2 id="conversations-heading" className={SECTION_HEADING_CLASS}>
            Conversations
          </h2>

          {conversationsLoading && <LoadingRow label="Loading your conversations..." />}
          {conversationsError && (
            <p role="alert" className="text-sm text-destructive">{conversationsError}</p>
          )}

          {!conversationsLoading && !conversationsError && conversations.length === 0 && (
            <EmptyState icon={MessageCircle}>
              No conversations yet — tap "Message" on someone's post to start one.
            </EmptyState>
          )}

          {conversations.length > 0 && (
            <ul className="grid gap-2">
              {conversations.map((conversation) => {
                const isLastMine = conversation.lastSenderId === currentUserId;
                const isUnread = unreadIds.has(conversation.conversationId);

                return (
                  <li key={conversation.conversationId}>
                    <Link
                      to={`/messages/dm/${conversation.otherUserId}`}
                      state={{ otherUserName: conversation.otherUserName }}
                      className={ROW_CLASS}
                    >
                      <span className="relative shrink-0">
                        <UserAvatar name={conversation.otherUserName} />
                        {isUnread && (
                          <span
                            className="absolute -top-0.5 -right-0.5 size-3 rounded-full border-2 border-card bg-destructive"
                            aria-hidden="true"
                          />
                        )}
                      </span>
                      <span className="grid min-w-0 flex-1 gap-0.5">
                        <span className="flex items-baseline justify-between gap-2">
                          <span className={cn("truncate", isUnread ? "font-bold" : "font-semibold")}>
                            {conversation.otherUserName}
                            {isUnread && <span className="sr-only"> (unread)</span>}
                          </span>
                          <time
                            className="shrink-0 text-xs text-muted-foreground"
                            dateTime={conversation.lastAt ? conversation.lastAt.toISOString() : undefined}
                          >
                            {formatMessageTime(conversation.lastAt)}
                          </time>
                        </span>
                        <span
                          className={cn(
                            "truncate text-sm",
                            isUnread ? "font-semibold text-foreground" : "text-muted-foreground"
                          )}
                        >
                          {isLastMine ? "You: " : ""}
                          {conversation.lastText}
                        </span>
                      </span>
                      <ChevronRight className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        <section className="grid gap-3" aria-labelledby="swap-chats-heading">
          <h2 id="swap-chats-heading" className={SECTION_HEADING_CLASS}>
            Swap chats
          </h2>

          {loading && <LoadingRow label="Loading your swap chats..." />}
          {error && <p role="alert" className="text-sm text-destructive">{error}</p>}

          {!loading && !error && sessions.length === 0 && (
            <EmptyState icon={Repeat}>
              No swap chats yet — request a swap on a post from the feed to start one.
            </EmptyState>
          )}

          {sessions.length > 0 && (
            <ul className="grid gap-2">
              {sessions.map((session) => {
                const post = session.get("post");
                const otherUserName = getOtherParticipantName(session, currentUser.id);
                const otherUserId = getOtherParticipantId(session, currentUser.id);
                const status = session.get("status") || "pending";
                const conversationId =
                  otherUserId ? getConversationId(currentUser.id, otherUserId) : null;
                const isUnread = Boolean(conversationId) && unreadIds.has(conversationId);

                return (
                  <li key={session.id}>
                    <Link to={`/messages/${session.id}`} className={ROW_CLASS}>
                      <span className="relative shrink-0">
                        <UserAvatar name={otherUserName} />
                        <span className="absolute -right-1 -bottom-1 flex size-5 items-center justify-center rounded-full border-2 border-card bg-primary text-primary-foreground">
                          <Repeat className="size-2.5" aria-hidden="true" />
                        </span>
                        {isUnread && (
                          <span
                            className="absolute -top-0.5 -left-0.5 size-3 rounded-full border-2 border-card bg-destructive"
                            aria-hidden="true"
                          />
                        )}
                      </span>
                      <span className="grid min-w-0 flex-1 gap-0.5">
                        <span className={cn("truncate", isUnread ? "font-bold" : "font-semibold")}>
                          {otherUserName}
                          {isUnread && <span className="sr-only"> (unread)</span>}
                        </span>
                        <span
                          className={cn(
                            "truncate text-sm",
                            isUnread ? "font-semibold text-foreground" : "text-muted-foreground"
                          )}
                        >
                          {post ? post.get("title") || "a meal post" : "a meal post"}
                        </span>
                      </span>
                      <Badge variant={status === "active" ? "swap" : "outline"} className="capitalize">
                        {status}
                      </Badge>
                      <ChevronRight className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </main>
    </div>
  );
}

function LoadingRow({ label }) {
  return (
    <p className="flex items-center gap-2 text-sm text-muted-foreground">
      <Loader2 className="size-4 animate-spin" aria-hidden="true" />
      {label}
    </p>
  );
}

function EmptyState({ icon: Icon, children }) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-xl border border-dashed bg-card p-8 text-center">
      <span className="flex size-12 items-center justify-center rounded-full bg-secondary text-primary">
        <Icon className="size-5" aria-hidden="true" />
      </span>
      <p className="text-sm text-muted-foreground">{children}</p>
    </div>
  );
}
