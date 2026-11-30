# Suniye · Round 2 prototype

A voice-first public-announcement prototype focused on the bus-station journey. It captures a short announcement clip on request, transcribes it, checks the transcript against the confirmed bus preference, translates it when needed, and alerts on a match.

## Run locally

```sh
npm install
cp .env.example .env
```

Set `SARVAM_API_KEY` in the local `.env` file, then run:

```sh
npm run dev
```

Open the Vite URL printed in the terminal. The demo samples work without a key. Real audio transcription and translation require a valid key. The backend reads the key from `.env`; it is never sent to the browser. `.env` is ignored by Git.

## Try the real audio flow

1. Choose **Bus Station**, confirm the bus preferences, then start the session.
2. Select **Record audio**, speak an announcement, and finish the clip. Recording stops automatically at 25 seconds.
3. The browser submits the audio file to `/api/transcribe`. Saaras v4 returns the original transcript and detected language.
4. If needed, the backend uses Mayura to translate the transcript to English for matching, then to the chosen alert language for the matched alert. Original and translated text remain separate.
5. A matching bus opens the alert; uncertain route details remain marked for review. A non-matching bus is kept in session history without an alert.

The prototype processes audio only after the user records and submits a clip. It does not monitor ambient audio. Simulated sample announcements remain available as a fallback.

## Structure

- `src/main.jsx` — guided screens, audio capture, status states, matching, alert and history.
- `src/style.css` — responsive visual system and motion states.
- `server/index.js` — API status, Saaras v4 transcription and Mayura translation proxy.
- `.env.example` — environment variable template.

Sarvam requests use the documented [Saaras v4 transcription endpoint](https://docs.sarvam.ai/api/api-guides-tutorials/speech-to-text/rest-api) and [Mayura translation endpoint](https://docs.sarvam.ai/api-reference/text/translate-text).
