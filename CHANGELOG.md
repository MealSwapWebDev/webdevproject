# CHANGELOG

## v0.5.0 - 2026-12-06

**Added**

- Tailwind CSS v4 (via @tailwindcss/vite) and shadcn/ui for plain JavaScript (User Story 4)
- shadcn components in src/Components/ui: button, card, badge, dialog, input, textarea, label, select, separator
- "Herb Garden" design system defined once as theme variables in index.css (colors, Plus Jakarta Sans font, 12px radius, soft shadows)
- TransactionBadge with a distinct badge style per transaction type (Swap Only / Sell Only / Swap or Sell)
- PhotoDropzone upload area with preview, shared by Create Post and Edit Profile
- InvalidateMapSize helper so maps inside dialogs render at the correct size
- UserAvatar (photo or initials) and ChatHeader shared components
- Empty states for "no meals match your filters" and "no comments yet"

**Changed**

- Feed page: Airbnb-style split layout with post Cards on the left and a sticky full-height map on the right (stacked with a draggable divider on narrow screens)
- Post cards show image, title, cook, location, prep date, servings, transaction and dietary-tag badges, with hover shadows
- Like / Message / Request Swap use shadcn Buttons
- Create Post opens in a shadcn Dialog with a sectioned form, upload area, spinners and clearer errors (same fields, validation and submit logic)
- Image crop step is a nested shadcn Dialog
- Post detail page and swap chat header/map restyled with Card, Badge and Button
- Navbar, Profile, Login/Register restyled to match
- Messages redesigned in an Instagram-DM style: conversations and swap chats as rounded card rows with avatars, last-message preview and time; chats in a card with a header bar (avatar, name, profile link), grouped bubbles and a rounded composer with a send button
- Maps are isolated (z-0) so dialogs, dropdowns and the navbar always render above them

**Fixed**

- The @ import alias in vite.config.js pointed at the drive root instead of src/
- Lint now passes (the 3 existing set-state-in-effect errors on image previews are documented exceptions)

**Removed**

- Vite template CSS (App.css, purple template variables, the fixed-width #root column)
- CreatePostModal and the unused CreatePost.css, Feed.css, PostDetail.css, Profile.css, Navbar.module.css, ImageCropModal.css, LocationPicker.css, LocationConfirmMap.css and Messages.css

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
