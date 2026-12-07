# CHANGELOG

## v0.4.0 - 2026-12-06

**Added**

- Added direct messages between users with MessageService (User Story 3)
- Added private messages (only sender and receiver can read them)
- Added Message button on posts and conversation page at /messages/dm/:otherUserId
- Added auto-refresh for new messages
- Added Tailwind CSS v4 and shadcn/ui components (User Story 4)
- Added "Herb Garden" theme colors and font in index.css
- Added shared TransactionBadge, PhotoDropzone, UserAvatar and ChatHeader components

**Changed**

- Renamed the site to Forkful
- Changed feed to a split layout with post cards and a sticky map
- Moved Create Post into a dialog
- Restyled post detail, swap chat, Navbar, Profile and Login/Register pages
- Restyled Messages in an Instagram-DM style
- Changed swap chat to show the real message thread
- Fixed the @ import alias and lint errors

**Removed**

- Removed old Vite template CSS and per-page CSS files
- Removed CreatePostModal and MessageThreadPlaceholder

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
