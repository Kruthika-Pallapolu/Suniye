# Suniye

Suniye is a voice-first accessibility app for following public announcements in multilingual transport and service locations. A user configures an alert, starts a browser microphone session, and receives an alert when a finalized announcement matches the saved intent. Suniye processes audio from the user's microphone; it does not connect to venue public-address systems or run as a background listening service.

## Environments

One shared experience supports six environments:

| Mode | Environment | Alert information |
| --- | --- | --- |
| Transport | Bus Station | Bus number, origin and destination; platform extraction |
| Transport | Railway Station | Train number/name, boarding station, destination and optional platform |
| Transport | Airport | Flight, destination, airline and arrival/departure context; gate and baggage updates |
| Service | Hospital | Token, department, doctor and consultation room |
| Service | Bank | Token, service and preferred counter |
| Service | Government Office | Application/token, department, service, counter and room |

The app normalizes supported spoken English numbers, checks finalized transcripts against the selected alert, and avoids notifications for unrelated or conflicting identifiers. Critical safety announcements are surfaced separately. Matched and unmatched finalized announcements appear in browser History.

## How it works

The browser captures microphone audio and streams mono 16 kHz PCM to the Node.js backend over a WebSocket. The backend connects to Sarvam Saaras v4 for live speech recognition and uses Sarvam Mayura for translation. Credentials stay on the backend. Partial text is shown as it arrives; only final transcripts are translated for matching and notification handling.

## Requirements

- Node.js 20 or newer and npm
- A Sarvam API key for live transcription and translation
- A modern browser with microphone access; microphone use requires localhost or HTTPS

## Install and configure

```sh
npm ci
test -f .env || cp .env.example .env
```

Put the key in the backend's local `.env` file:

```dotenv
SARVAM_API_KEY=your_key_here
```

Do not put the Sarvam key in a `VITE_` variable. `.env` is ignored by Git. If the key is absent, the interface and separate demo remain available, while live Sarvam functions show a configuration error.

| Variable | Used by | Purpose |
| --- | --- | --- |
| `SARVAM_API_KEY` | Node.js backend only | Authenticates Saaras and Mayura requests |
| `VITE_API_BASE_URL` | Frontend build | Optional API origin. Leave blank for the single-domain Vercel deployment and local Vite proxy. |
| `SUNIYE_ALLOWED_ORIGINS` | Node.js backend | Optional comma-separated extra origins for cross-origin local development; same-origin Vercel requests need no setting. |
| `PORT` | Node.js backend | Listening port for local Node.js development; default is `8787`. Vercel manages its function port. |

## Local development

Start both Vite and the Node.js backend in one terminal:

```sh
npm run dev
```

Open **http://127.0.0.1:5173**. Vite serves the frontend and proxies `/api` HTTP requests and `/api/transcribe-stream` WebSocket upgrades to the backend at `127.0.0.1:8787`.

To run them separately in two terminals:

```sh
npm run dev:backend
npm run dev:frontend
```

To run only the backend, use `npm run server`. Its status endpoint is `http://127.0.0.1:8787/api/status` and reports whether the key is configured without returning its value.

## Tests and production build

```sh
npm test
npm run check:server
npm run build
```

The automated tests cover the six environment matchers, number normalization, unrelated and conflicting announcements, alert deduplication, History wiring, PCM framing, Saaras realtime events, and session cancellation. They do not replace a real-browser microphone test with a valid Sarvam account.

## Deploy the complete app as one Vercel project

Import this repository once into Vercel, using the repository root as the project root. The checked-in `vercel.json` builds the Vite frontend into `dist` and routes `/api/*` to one Node.js function that exports the existing Express HTTP server. That server handles `/api/status`, `/api/transcribe`, `/api/translate`, and the `/api/transcribe-stream` WebSocket upgrade. The frontend uses relative `/api` and same-origin `ws:`/`wss:` URLs; do not set `VITE_API_BASE_URL` for Vercel.

**Vercel project settings**

- Framework preset: Vite (auto-detected)
- Root directory: repository root
- Build command: `npm run build`
- Output directory: `dist`
- Install command: `npm ci`
- Node.js runtime: 20 or newer; Node 22 is recommended
- Fluid Compute: enabled (required for WebSockets)
- Environment variable: `SARVAM_API_KEY`, configured as a secret for Production and Preview as needed
- Do not define `VITE_API_BASE_URL` for this deployment. Do not put `SARVAM_API_KEY` in any `VITE_` variable.

The `/api/transcribe-stream` connection carries the same live 16 kHz mono PCM stream as local development. Vercel closes a WebSocket when its function reaches its maximum duration. The Hobby limit is 300 seconds; Suniye rotates the connection before that limit while keeping microphone capture active and buffering frames during the handshake. The transcript stream can have a brief reconnect interval. The current Vercel WebSocket guide still contains a beta label, while Vercel's October 20, 2026 changelog announces general availability; use the current Function limits and confirm WebSockets are enabled for the project.

Vercel Functions accept request bodies up to 4.5 MB. The existing multipart audio-upload feature therefore accepts recordings up to 4 MB on Vercel and shows a clear error for larger converted files. Local Node development retains the existing 20 MB limit. Realtime microphone streaming does not upload a single large audio body and remains separate from this upload limit.

To deploy, connect the repository in Vercel, add `SARVAM_API_KEY` under **Project Settings → Environment Variables**, and deploy. The logo and favicon remain served from `public/assets/suniye-logo.png` and `index.html`.

## Privacy and current limits

History is stored in the browser's local storage, not a shared account or server database. Keep the page open while listening. Recognition and translation quality depend on the recording and provider responses. Demo examples are simulated and are separate from live microphone processing. A Vercel function can serve a bounded live session; the browser reconnects for longer sessions. Test live audio in the target browser, language, and environment before relying on alerts.
