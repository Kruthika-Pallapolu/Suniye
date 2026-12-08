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
| `VITE_API_BASE_URL` | Frontend build | Backend origin for Vercel, for example `https://suniye-api.onrender.com`; leave blank locally |
| `SUNIYE_ALLOWED_ORIGINS` | Node.js backend | Comma-separated exact frontend origins allowed for cross-origin HTTP and WebSocket requests |
| `PORT` | Node.js backend | Listening port; Render supplies this in its runtime environment, local default is `8787` |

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

## Deploy frontend to Vercel and backend to Render

### Render backend

Create a Render **Web Service** from this repository using the **Node** runtime:

- Build command: `npm ci`
- Start command: `npm run server`
- Health check path: `/api/status`
- Environment variables: `SARVAM_API_KEY` (secret) and `SUNIYE_ALLOWED_ORIGINS` (the exact Vercel site origin, such as `https://suniye.vercel.app`)

The server binds to `0.0.0.0` and uses Render's `PORT`. Add any Vercel preview origins that should be allowed as comma-separated values in `SUNIYE_ALLOWED_ORIGINS`.

### Vercel frontend

Import the repository into Vercel as a Vite project:

- Build command: `npm run build`
- Output directory: `dist`
- Environment variable: `VITE_API_BASE_URL=https://<your-render-service>.onrender.com` (origin only, no `/api` suffix)

Redeploy after setting the variable. The frontend sends HTTP requests to that backend and constructs `wss://` for realtime WebSocket traffic when the backend URL uses HTTPS. Never add `SARVAM_API_KEY` to Vercel.

## Privacy and current limits

History is stored in the browser's local storage, not a shared account or server database. Keep the page open while listening. Recognition and translation quality depend on the recording and provider responses. Demo examples are simulated and are separate from live microphone processing. Test live audio in the target browser, language, and environment before relying on alerts.
