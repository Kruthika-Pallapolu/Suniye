# Suniye

Suniye is a voice-first announcement assistant prototype. It captures microphone audio in the browser, streams mono 16 kHz PCM to Sarvam Saaras v4 for live transcription and language detection, uses Sarvam Mayura for translation when needed, and matches finalized announcements against Bus Station or Hospital alert preferences. Matched alerts include persistent sound/vibration options and acknowledgement; demo mode remains available.

## Architecture

- **Frontend:** React 18 and Vite, built into static assets and served by Nginx.
- **Backend:** Express on Node.js, running as a separate container on the private Compose network.
- **Proxy:** Nginx serves the frontend and forwards `/api/*` requests to `backend:8787`. It forwards WebSocket upgrades for `/api/transcribe-stream` as well as regular API requests.
- **Sarvam:** Saaras and Mayura calls are made only by the backend. `SARVAM_API_KEY` is not part of the frontend bundle.

The browser microphone is accessed from the web page. For a local Docker run, use `http://localhost:8080`, which browsers treat as a secure context for microphone access. Public deployments need HTTPS for microphone access.

## Prerequisites

- Docker Desktop for Mac (or Docker Engine) with Docker Compose v2.
- A Sarvam API key for real transcription and translation. The app and demo mode still start without a key; live Sarvam features report that configuration is missing.

## Configure Sarvam securely

Create the local environment file from the placeholder template:

```sh
cp .env.example .env
```

Add your key to `SARVAM_API_KEY` in `.env` on your machine. Do not put the key in frontend code or commit `.env`. Compose passes the value only to the backend container; `.env` is excluded from the Docker build context and Git.

## Start with Docker

From the project directory, run:

```sh
docker compose up --build
```

Open **http://localhost:8080**. Microphone access is requested by the browser when you start a listening session. To use a different local port, set `SUNIYE_PORT` in `.env` (for example, `SUNIYE_PORT=8090`) and open that port instead.

Stop the containers with **Ctrl+C** in the foreground, or from another terminal:

```sh
docker compose down
```

To view service logs:

```sh
docker compose logs -f frontend backend
```

## Health and troubleshooting

- Frontend container health: `http://localhost:8080/health` should return `ok`.
- Backend status through the proxy: `http://localhost:8080/api/status` returns whether Sarvam is configured, without returning the key.
- **Live features say Sarvam is unavailable:** check that `.env` contains a non-empty `SARVAM_API_KEY`, then restart with `docker compose up --build`.
- **Microphone permission is unavailable:** allow microphone access for `localhost` in the browser and check macOS Privacy & Security → Microphone. Use `http://localhost`, not a LAN IP over plain HTTP.
- **Page cannot reach the backend:** check `docker compose ps` and `docker compose logs backend frontend`; Compose waits for the backend health check before starting Nginx.
- **Realtime connection fails:** the browser connects to `/api/transcribe-stream`; Nginx upgrades that connection and forwards it to the backend. Check backend logs for the upstream Saaras handshake status. Live streaming also requires a valid key and outbound access to `api.sarvam.ai:443` from the backend container.
- **Port 8080 is occupied:** set `SUNIYE_PORT` to an available port in `.env`, then restart Compose.

## Prototype scope

The current prototype supports live microphone streaming, partial and final transcription, automatic language detection, translation, Bus Station and Hospital intent matching, notification history, and persistent acknowledged alerts. Demo mode remains a separate fallback. Audio capture is limited to an active user-started session; the app does not listen in the background. Public production hosting, multi-user accounts, durable shared history, and scaling beyond a single prototype instance are future expansion work.

## Local development

```sh
npm install
cp .env.example .env
npm run dev
```

The Vite development server proxies `/api` and WebSocket traffic to the Express backend on port `8787`.
