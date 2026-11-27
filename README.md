# TuneRoom — Synchronized Listening Rooms

TuneRoom is a full-stack synchronized music listening room web application where friends join a virtual room and listen to the exact same track at the exact same moment. Play, pause, seek, and skip stay synchronized in real time across devices using a server-authoritative WebSocket clock and drift correction.

**Live Deployment:** https://ais-pre-wlv7rzj7y2stlqvfglkhfy-988958422357.asia-east1.run.app

## Features

- **Synchronized Playback Engine**: Server-authoritative playback state (`isPlaying`, `positionSec`, `updatedAtMs`, monotonic sequence number) with WebSocket `sync:ping` / `sync:pong` clock-offset calibration and smooth playback-rate drift correction (`±350ms` tolerance).
- **Late Joiners & Reconnection Recovery**: Joining late, refreshing mid-song, or recovering from network drops jumps straight to the live beat.
- **Auth & Guest Access**: Secure account registration and login (`scrypt` salted password hashing + HMAC-SHA256 tokens), `HttpOnly` session restoration, plus instant Guest Join.
- **Rooms & Sharing**: Create public or private rooms with unique codes (`TR-XXXX`) and shareable invite links (`/room/TR-XXXX`).
- **Collaborative Queue**: Add tracks from the built-in Studio Library (streamed as real PCM WAV with HTTP `Range` seeking) or custom audio URLs; upvote, downvote, reorder, and remove tracks; automatic skip with a room notice if a track fails to load.
- **Host Controls & Automatic Handoff**: Hosts can lock/unlock rooms, mute/unmute chat, toggle playback permissions (`Everyone` vs `Host Only`), transfer host role, remove members, or delete rooms. Disconnecting hosts trigger an 8-second refresh grace period followed by automatic handoff to the longest-standing online member.
- **Live Chat & Floating Reactions**: Real-time chat with system announcements, anti-spam rate limiting, and animated floating emoji reactions (`🔥`, `❤️`, `🎧`, `✨`, `🙌`, `🎶`).

## Tech Stack

- **Frontend**: React 19, TypeScript, Tailwind CSS v4, Lucide Icons
- **Backend**: Node.js 22, Express 4, `ws` WebSockets, `node:sqlite` (SQLite with WAL mode)
- **Audio Streaming**: Server-synthesized stereo PCM WAV endpoints with HTTP `206 Partial Content` byte-range seeking

## Demo Login Credentials

Seeded automatically on startup:

| Role | Email | Password |
| :--- | :--- | :--- |
| Host (`Late Night Analog`, `Velvet Jazz Session`) | `alex@tuneroom.app` | `TuneRoomDemo1!` |
| Host (`Nordic Ambient & Study`) | `maya@tuneroom.app` | `TuneRoomDemo2!` |
| Member | `sam@tuneroom.app` | `TuneRoomDemo3!` |

Pre-seeded public room codes: `TR-2048`, `TR-5190`, `TR-7731`.

## Setup & Run Instructions

```bash
# 1. Install dependencies
npm install

# 2. Configure environment variables (optional for local dev)
cp .env.example .env

# 3. Start full-stack dev server (Express + WebSockets + Vite middleware on port 3000)
npm run dev

# 4. Build and run production server
npm run build
npm start
```

## Environment Variables

| Variable | Description | Default |
| :--- | :--- | :--- |
| `PORT` | HTTP and WebSocket server port | `3000` |
| `SESSION_SECRET` | HMAC-SHA256 signing key for auth tokens | Ephemeral 32-byte random secret if unset |
| `DB_PATH` | SQLite database file path | `./data/tuneroom.db` |
