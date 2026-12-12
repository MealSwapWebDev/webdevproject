# Forkful

A meal-sharing web app where users post homemade food, swap or sell it, and message each other to arrange a pickup.

## Contributors

- Matthew Oatman moatman2@nd.edu
- Veronica Dunne vdunne@nd.edu

## Feature 6

- **Create Post:** logged-in users can share a meal; new posts appear on the Home feed and the user's Profile
- **Image Upload:** choose a photo from your files, crop and preview it, and it's stored in Back4App and shown on the feed, map and profile
- **Direct Messages:** private one-to-one chats with other users, started from the Message button on a post, with new messages loading automatically
- **Redesign:** a cohesive look built with Tailwind CSS and shadcn/ui, including a feed beside a map and Instagram-style Messages

## Tech Stack

- React 19 + Vite
- Parse SDK with a Back4App backend
- React Router
- Leaflet / React Leaflet (maps)
- Tailwind CSS v4 + shadcn/ui
- Deployed on Vercel

## Deployment

Deployed on Vercel with automatic CI/CD: pushes to `main` deploy to production, and every pull request gets its own preview URL.

- **Live URL:** https://webdevproject-jet.vercel.app
- Build command: `npm run build` (Vite) · Output directory: `dist`
- `vercel.json` adds a SPA rewrite so client-side routes (e.g. `/Profile/1`) work on refresh/direct load.

# React + Vite

This template provides a minimal setup to get React working in Vite with HMR and some ESLint rules.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Oxc](https://oxc.rs)
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/)

## React Compiler

The React Compiler is not enabled on this template because of its impact on dev & build performances. To add it, see [this documentation](https://react.dev/learn/react-compiler/installation).

## Expanding the ESLint configuration

If you are developing a production application, we recommend using TypeScript with type-aware lint rules enabled. Check out the [TS template](https://github.com/vitejs/vite/tree/main/packages/create-vite/template-react-ts) for information on how to integrate TypeScript and [`typescript-eslint`](https://typescript-eslint.io) in your project.
