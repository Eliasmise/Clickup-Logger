# ClickUp Time Tracker

Cross-platform desktop app (macOS/Windows) built with Electron + React + TypeScript for viewing assigned ClickUp tasks and logging time with mandatory notes.

## Features

- Secure token handling with `keytar` when available, encrypted fallback via Electron `safeStorage`
- Tasks tab filtered by configurable statuses (default: Internal Review, In Progress, Pre-Mortem, Queued)
- Per-task time logging with required note/description
- Dashboard tab with weekly total hours (Mon-Sun), daily breakdown, and recent entries
- Settings tab with PAT test connection, Team ID, optional List IDs/Space IDs, statuses, and Mock Mode
- Mock Mode (default off) for development without a token

## Prerequisites

- Node.js 20+
- npm 10+
- ClickUp Personal Access Token (for real API mode)

## Run Locally

```bash
npm install
npm run dev
```

This starts:
- Vite dev server for renderer
- TypeScript watch build for Electron main/preload
- Electron app with auto-restart for main process changes

## Build Desktop App

```bash
npm run build
```

This compiles renderer + Electron process and runs `electron-builder`.

## ClickUp Setup

1. Open ClickUp web app.
2. Generate a Personal Access Token:
   - Avatar -> My Settings -> Apps -> API Token / Personal Token
3. In the app, open **Settings** and set:
   - Personal Access Token
   - Team/Workspace ID
   - Optional List IDs and/or Space IDs
4. Click **Test Connection** to confirm user identity.

### Finding IDs

- Team/Workspace ID:
  - In ClickUp API responses or workspace URLs/account settings; use the numeric team id required by ClickUp v2 endpoints.
- List IDs:
  - From list URL/API, usually numeric ids.
- Space IDs:
  - From space URL/API, usually numeric ids.

If team-wide task fetch is unavailable in your setup, provide List IDs or Space IDs in Settings.

## Security Notes

- PAT is never printed to logs.
- PAT is stored using `keytar` if possible.
- If `keytar` is unavailable, encrypted fallback storage is used via Electron `safeStorage`.

## Scripts

- `npm run dev` - run app in development
- `npm run typecheck` - run TypeScript checks
- `npm run build` - build and package app
- `npm run preview` - preview renderer build
