import Parse from "parse";

const Message = Parse.Object.extend("Message");
const ConversationRead = Parse.Object.extend("ConversationRead");

// Direct messages between two users. Both users share one thread, keyed by a
// deterministic conversationId (the two user ids, sorted, joined with "_").
//
// This backend's _User class permissions don't let one user read another
// user's record at all (see SwapService.js), so senderName/receiverName are
// denormalized onto each Message at send-time, the same way SwapSession
// stores requesterName/ownerName.
//
// Each Message gets an ACL that grants read access to the sender and the
// receiver only (no public read, and no write — messages are immutable).

// Messages fetched per query. Parse's default limit is 100, which would
// silently cut off longer threads / inboxes.
const QUERY_LIMIT = 1000;

// Retries a query once on a transient Back4App 500, same pattern used by
// getAllPosts/getCommentsByPostId.
const withRetry = async (queryFn) => {
  let lastError;

  for (let attempt = 0; attempt < 2; attempt += 1) {
    try {
      return await queryFn();
    } catch (error) {
      lastError = error;
      if (attempt === 0) {
        await new Promise((resolve) => setTimeout(resolve, 500));
      }
    }
  }

  throw lastError;
};

// Deterministic id shared by both participants, regardless of who sends.
export const getConversationId = (userIdA, userIdB) => {
  if (!userIdA || !userIdB) {
    throw new Error("Two user ids are required to build a conversationId.");
  }

  return [userIdA, userIdB].sort().join("_");
};

// Display name for a logged-in Parse.User (same logic CreatePost uses for
// cookName): "First Last", falling back to the username.
export const getUserDisplayName = (user) => {
  if (!user) {
    return "Unknown user";
  }

  const firstName = user.get("firstName") || "";
  const lastName = user.get("lastName") || "";

  return `${firstName} ${lastName}`.trim() || user.get("username") || "Unknown user";
};

// CREATE - send a message from senderId to receiverId.
export const sendMessage = async ({ senderId, senderName, receiverId, receiverName, text }) => {
  if (!senderId || !receiverId) {
    throw new Error("senderId and receiverId are both required.");
  }

  if (senderId === receiverId) {
    throw new Error("You can't message yourself.");
  }

  const trimmedText = (text || "").trim();

  if (!trimmedText) {
    throw new Error("A message can't be empty.");
  }

  const acl = new Parse.ACL();
  acl.setPublicReadAccess(false);
  acl.setPublicWriteAccess(false);
  acl.setReadAccess(senderId, true);
  acl.setReadAccess(receiverId, true);

  const message = new Message({
    senderId,
    senderName: senderName || "Unknown user",
    receiverId,
    receiverName: receiverName || "Unknown user",
    conversationId: getConversationId(senderId, receiverId),
    text: trimmedText,
  });
  message.setACL(acl);

  return message.save();
};

// READ - messages in a conversation, oldest first. Pass `since` (a Date) to
// only fetch messages created after it, which is what polling uses.
export const getMessagesByConversationId = (conversationId, since) => {
  if (!conversationId) {
    throw new Error("A conversationId is required.");
  }

  return withRetry(() => {
    const query = new Parse.Query(Message)
      .equalTo("conversationId", conversationId)
      .ascending("createdAt")
      .limit(QUERY_LIMIT);

    if (since) {
      query.greaterThan("createdAt", since);
    }

    return query.find();
  });
};

// READ - one entry per conversation the user is part of, newest first, each
// with the other person's name and a preview of the latest message.
// There's no Conversation class, so this groups the user's messages
// client-side; the first message seen per conversationId is its newest.
export const getConversationsForUserId = async (userId) => {
  if (!userId) {
    throw new Error("A userId is required.");
  }

  const messages = await withRetry(() => {
    const asSender = new Parse.Query(Message).equalTo("senderId", userId);
    const asReceiver = new Parse.Query(Message).equalTo("receiverId", userId);

    return Parse.Query.or(asSender, asReceiver)
      .descending("createdAt")
      .limit(QUERY_LIMIT)
      .find();
  });

  const conversations = new Map();

  messages.forEach((message) => {
    const conversationId = message.get("conversationId");

    if (!conversationId || conversations.has(conversationId)) {
      return;
    }

    const isMine = message.get("senderId") === userId;

    conversations.set(conversationId, {
      conversationId,
      otherUserId: isMine ? message.get("receiverId") : message.get("senderId"),
      otherUserName: (isMine ? message.get("receiverName") : message.get("senderName")) || "Unknown user",
      lastText: message.get("text") || "",
      lastSenderId: message.get("senderId"),
      lastAt: message.createdAt,
    });
  });

  return Array.from(conversations.values());
}

// CREATE/UPDATE - marks every message in conversationId as read by userId,
// as of right now. Upserts a single row per (userId, conversationId) pair,
// rather than flagging individual messages, since there's no per-user write
// access to someone else's sent Message (see the ACL above).
export const markConversationRead = async (userId, conversationId) => {
  if (!userId || !conversationId) {
    return;
  }

  const existing = await withRetry(() =>
    new Parse.Query(ConversationRead)
      .equalTo("userId", userId)
      .equalTo("conversationId", conversationId)
      .first()
  );

  if (existing) {
    existing.set("lastReadAt", new Date());
    return existing.save();
  }

  const acl = new Parse.ACL();
  acl.setPublicReadAccess(false);
  acl.setPublicWriteAccess(false);
  acl.setReadAccess(userId, true);
  acl.setWriteAccess(userId, true);

  const record = new ConversationRead({ userId, conversationId, lastReadAt: new Date() });
  record.setACL(acl);

  return record.save();
};

// READ - which of userId's conversations (direct messages and swap chats
// both share the same conversationId scheme — see getConversationId above)
// have a message from the other person newer than userId last read them.
// Used for the unread badge on the navbar and the /messages page.
export const getUnreadConversationIds = async (userId) => {
  if (!userId) {
    return new Set();
  }

  const [conversations, readRecords] = await Promise.all([
    getConversationsForUserId(userId),
    withRetry(() =>
      new Parse.Query(ConversationRead).equalTo("userId", userId).limit(QUERY_LIMIT).find()
    ),
  ]);

  const lastReadByConversation = new Map(
    readRecords.map((record) => [record.get("conversationId"), record.get("lastReadAt")])
  );

  const unread = new Set();

  conversations.forEach((conversation) => {
    if (conversation.lastSenderId === userId) return;

    const lastReadAt = lastReadByConversation.get(conversation.conversationId);
    if (!lastReadAt || conversation.lastAt > lastReadAt) {
      unread.add(conversation.conversationId);
    }
  });

  return unread;
};;
