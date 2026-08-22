# Project Architecture - Devilish Devil

This document details the folder structure, core components, and data synchronization flow of the Devilish Devil platformer game.

## Directory Structure

*   `src/components/` — Reusable presentation components.
    *   `ui/` — Low-level style primitives (Button, Card, Input).
    *   `Sidebar.tsx` — Navigation panel containing current user statistics.
*   `src/hooks/` — Custom utility hooks.
    *   `use-auth.ts` — Authentication provider handling session persistence.
*   `src/pages/` — Main page controllers.
    *   `Landing.tsx` — Game showcase with retro layout.
    *   `Auth.tsx` — Portal offering guest/email OTP login.
    *   `Dashboard.tsx` — Protected router displaying user lifetime stats.
    *   `Play.tsx` — Binds the HTML5 Canvas loop and gameplay controls.
*   `src/convex/` — Backend schemas and queries (supports Convex serverless deployments).

## State Synchronization Flow

```mermaid
graph TD
    PlayComponent[src/pages/Play.tsx] -->|On Mount| useAuthHook[src/hooks/use-auth.ts]
    PlayComponent -->|Increment Deaths| useAuthHook
    PlayComponent -->|Clear game & score| useAuthHook
    useAuthHook -->|Local mode| LocalStorage[Browser localStorage]
    useAuthHook -->|Cloud mode| ConvexDB[Convex Serverless DB]
```
