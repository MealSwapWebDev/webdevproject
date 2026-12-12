# CHANGELOG

## v0.4.0 - 2026-12-12

**Added**

- Added Create Post form for logged-in users; new posts show on the Home feed and the user's Profile
- Added image upload with preview, stored in Back4App and shown on the feed, map popups and profile grid
- Added direct messages between users with MessageService
- Added private messages (only sender and receiver can read them)
- Added Message button on posts and auto-refreshing conversation pages
- Added Tailwind CSS v4 and shadcn/ui with the "Herb Garden" theme
- Added shared TransactionBadge, PhotoDropzone, UserAvatar and ChatHeader components

**Changed**

- Renamed the site to Forkful
- Restyled all pages, including a split feed with a sticky map and Instagram-DM-style Messages
- Moved Create Post into a dialog
- Changed swap chat to show the real message thread
- Fixed the @ import alias and lint errors

**Removed**

- Removed old template and per-page CSS, CreatePostModal and MessageThreadPlaceholder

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
