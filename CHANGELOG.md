# CHANGELOG

## v0.4.0 - 2026-12-06

**Added**

- Direct messages between users (User Story 3), stored in the Back4App `Message` class
- MessageService with send, conversation, and inbox queries (retry once on Back4App 500s)
- Shared conversationId per pair of users (sorted user ids joined with "_")
- Per-message ACL so only the sender and receiver can read a message
- "Message" button on posts (hidden on your own posts) that opens a chat with the cook
- Conversations list on /messages with the other user's name, last message preview, newest first
- Conversation page at /messages/dm/:otherUserId with sent/received message bubbles
- Polling for new messages (every 4s in a chat, every 10s on the inbox) without a page reload
- Empty states for "no conversations yet" and "no messages yet"

**Changed**

- Swap chat page now shows the real message thread instead of the "coming soon" placeholder
- /messages now has separate "Conversations" and "Swap chats" sections

**Removed**

- MessageThreadPlaceholder component (replaced by MessageThread)

## v0.3.0 - 2026-11-6

**Added**

- Added Auth Components
- Added auth login and auth register connnected to back4app backend
- Added protected routes for /home and /profile/1 routes
- Added auth parse service
- Added logout button to navbar

**Changed**

- Changed / and /profile/1 routes to protectedRoutes

## v0.2.0 - 2026-10-16

**Added**

- Configured vite build system
- Navbar with routing to Home or Profile page
- Loading Asynchronous data with parse
- Parse models and services for Posts and Comments
- Added profile component tree branch

**Changed**

- Changed data loading from JSON to Parse from Back4App
