import express from 'express';
import cors from 'cors';
import multer from 'multer';
import dotenv from 'dotenv';
import http from 'node:http';
import https from 'node:https';
import { createHash, randomBytes } from 'node:crypto';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

dotenv.config();
export const app = express();
const configuredOrigins = new Set([
  'http://localhost:5173', 'http://127.0.0.1:5173',
  ...(process.env.SUNIYE_ALLOWED_ORIGINS || '').split(',').map(value => value.trim()).filter(Boolean),
]);
function isAllowedOrigin(origin, requestHost) {
  if (!origin || configuredOrigins.has(origin)) return true;
  try { return new URL(origin).host === requestHost; } catch { return false; }
}
app.use((req, res, next) => {
  const origin = req.get('origin');
  if (isAllowedOrigin(origin, req.get('host'))) return next();
  console.warn(`[suniye] request rejected status=403 reason=origin_not_allowed origin=${origin}`);
  return res.status(403).json({ error: 'This frontend origin is not allowed by the Suniye backend.' });
});
app.use(cors({ origin: true, methods: ['GET', 'POST', 'OPTIONS'], allowedHeaders: ['Content-Type', 'x-suniye-session-id'] }));
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: (process.env.VERCEL || process.env.SUNIYE_SERVERLESS) ? 4 * 1024 * 1024 : 20 * 1024 * 1024 },
});
app.use(express.json({ limit: '32kb' }));

function hasSarvamKey() {
  return Boolean(process.env.SARVAM_API_KEY?.trim());
}

function sessionLabel(req) {
  const value = req.get('x-suniye-session-id') || '';
  return /^\d{1,12}$/.test(value) ? value : 'manual';
}

async function readProviderResponse(response) {
  const raw = await response.text();
  try {
    return { payload: JSON.parse(raw), raw };
  } catch {
    return { payload: {}, raw };
  }
}

function providerError(payload, fallback) {
  const message = payload?.error?.message || (typeof payload?.error === 'string' ? payload.error : null) || payload?.detail || payload?.message || fallback;
  const key = process.env.SARVAM_API_KEY?.trim();
  return String(message).replace(/api-subscription-key[^\s]*/gi, '[redacted]').replace(key || '\u0000', '[redacted]').slice(0, 400);
}

function inspectPcm16Wav(buffer) {
  if (buffer.length < 44 || buffer.toString('ascii', 0, 4) !== 'RIFF' || buffer.toString('ascii', 8, 12) !== 'WAVE') return null;
  let format = null;
  let channels = null;
  let sampleRate = null;
  let bitsPerSample = null;
  let dataStart = null;
  let dataLength = null;
  for (let offset = 12; offset + 8 <= buffer.length;) {
    const id = buffer.toString('ascii', offset, offset + 4);
    const size = buffer.readUInt32LE(offset + 4);
    const start = offset + 8;
    if (start + size > buffer.length) break;
    if (id === 'fmt ' && size >= 16) {
      format = buffer.readUInt16LE(start);
      channels = buffer.readUInt16LE(start + 2);
      sampleRate = buffer.readUInt32LE(start + 4);
      bitsPerSample = buffer.readUInt16LE(start + 14);
    } else if (id === 'data') {
      dataStart = start;
      dataLength = size;
      break;
    }
    offset = start + size + (size % 2);
  }
  if (format !== 1 || bitsPerSample !== 16 || !channels || dataStart === null) return null;
  const samples = Math.floor(dataLength / 2);
  let sumSquares = 0;
  let peak = 0;
  for (let i = 0; i < samples; i++) {
    const amplitude = Math.abs(buffer.readInt16LE(dataStart + i * 2)) / 32768;
    peak = Math.max(peak, amplitude);
    sumSquares += amplitude * amplitude;
  }
  return {
    channels,
    sampleRate,
    seconds: samples / (sampleRate * channels),
    rms: samples ? Math.sqrt(sumSquares / samples) : 0,
    peak,
  };
}

app.get('/api/status', (_req, res) => {
  const sarvamConfigured = hasSarvamKey();
  res.json({ sarvamConfigured, engine: sarvamConfigured ? 'sarvam' : 'unavailable' });
});

app.post('/api/transcribe', upload.single('audio'), async (req, res) => {
  const sessionId = sessionLabel(req);
  const requestController = new AbortController();
  req.on('aborted', () => requestController.abort());
  res.on('close', () => { if (!res.writableEnded) requestController.abort(); });
  if (!hasSarvamKey()) return res.status(503).json({ error: 'SARVAM_API_KEY is not configured on the backend. Add it to the server environment and restart Suniye.', providerStatus: 503 });
  if (!req.file || req.file.size === 0) {
    console.warn(`[suniye] transcription rejected session=${sessionId}: no audio file or empty audio`);
    return res.status(400).json({ error: 'Choose a non-empty audio recording first.', providerStatus: 400 });
  }

  const incomingMimeType = req.file.mimetype || 'application/octet-stream';
  // Browser MediaRecorder may add codec parameters (for example,
  // audio/webm;codecs=opus). Sarvam documents the base MIME type; keep the
  // WebM container and codec intact, but send its canonical MIME value.
  const mimeType = incomingMimeType.split(';', 1)[0].trim().toLowerCase();
  const extensions = {
    'audio/webm': 'webm', 'audio/mp4': 'mp4', 'audio/m4a': 'm4a', 'audio/x-m4a': 'm4a',
    'audio/ogg': 'ogg', 'audio/opus': 'opus',
    'audio/aiff': 'aiff', 'audio/x-aiff': 'aiff', 'audio/wav': 'wav',
    'audio/x-wav': 'wav', 'audio/wave': 'wav', 'audio/vnd.wave': 'wav',
    'audio/mpeg': 'mp3', 'audio/mp3': 'mp3', 'audio/flac': 'flac',
    'audio/x-flac': 'flac', 'audio/aac': 'aac', 'audio/x-aac': 'aac', 'audio/amr': 'amr',
    'audio/x-ms-wma': 'wma',
  };
  const extension = extensions[mimeType];
  if (!extension) {
    console.warn(`[suniye] transcription rejected session=${sessionId} status=415 mime=${mimeType}`);
    return res.status(415).json({ error: `Unsupported audio MIME type: ${mimeType}.`, providerStatus: 415 });
  }
  const filename = req.file.originalname || `recording.${extension}`;
  console.info(`[suniye] upload completed session=${sessionId} bytes=${req.file.size} uploadedMime=${incomingMimeType} providerMime=${mimeType} model=saaras:v4 mode=transcribe`);
  const wavStats = mimeType === 'audio/wav' ? inspectPcm16Wav(req.file.buffer) : null;
  if (wavStats) {
    console.info(`[suniye] uploaded wav validated session=${sessionId} duration=${wavStats.seconds.toFixed(2)} sampleRate=${wavStats.sampleRate} channels=${wavStats.channels} rms=${wavStats.rms.toFixed(6)} peak=${wavStats.peak.toFixed(6)}`);
    if (wavStats.peak < 0.0005 || wavStats.rms < 0.0001) {
      console.warn(`[suniye] silent wav rejected session=${sessionId} before Sarvam request`);
      return res.status(422).json({ error: 'The recording contains silence or near-silence. No transcription request was sent.', stage: 'audio_validation' });
    }
  }
  try {
    const form = new FormData();
    form.append('file', new Blob([req.file.buffer], { type: mimeType }), filename);
    form.append('model', 'saaras:v4');
    form.append('mode', 'transcribe');

    const response = await fetch('https://api.sarvam.ai/speech-to-text', {
      method: 'POST',
      headers: { 'api-subscription-key': process.env.SARVAM_API_KEY },
      body: form,
      signal: AbortSignal.any([requestController.signal, AbortSignal.timeout(20000)]),
    });
    const { payload, raw } = await readProviderResponse(response);
    const requestId = payload?.error?.request_id || payload?.request_id || null;
    const transcriptLength = typeof payload.transcript === 'string' ? payload.transcript.length : 0;
    console.info(`[suniye] Saaras response session=${sessionId} status=${response.status} transcriptChars=${transcriptLength} language=${payload.language_code || 'unknown'} requestId=${requestId || 'none'}`);
    if (!response.ok) {
      const message = providerError(payload, 'Sarvam transcription failed.');
      console.error(`[suniye] Saaras failed session=${sessionId} status=${response.status} code=${payload?.error?.code || 'unknown'} requestId=${requestId || 'none'} message=${message}`);
      return res.status(response.status).json({ error: message, providerStatus: response.status, providerCode: payload?.error?.code || null, requestId });
    }
    if (typeof payload.transcript !== 'string' || !payload.transcript.trim()) {
      console.error(`[suniye] Saaras returned an empty transcript session=${sessionId} status=${response.status} language=${payload.language_code || 'unknown'} requestId=${requestId || 'none'}`);
      return res.status(502).json({ error: 'Sarvam returned an empty transcript. Try a clearer or longer recording.', providerStatus: response.status, providerRequestId: requestId, providerLanguageCode: payload.language_code || null });
    }

    console.info(`[suniye] transcript received session=${sessionId} chars=${transcriptLength} language=${payload.language_code || 'unknown'} requestId=${requestId || 'none'}`);
    return res.json({
      transcript: payload.transcript,
      languageCode: payload.language_code || null,
      languageProbability: payload.language_probability ?? null,
      requestId,
      providerStatus: response.status,
    });
  } catch (error) {
    const timedOut = error?.name === 'TimeoutError' || error?.name === 'AbortError';
    const status = timedOut ? 504 : 502;
    if (requestController.signal.aborted) return;
    console.error(`[suniye] Saaras request failed session=${sessionId} status=${status} type=${error?.name || 'unknown'}`);
    return res.status(status).json({
      error: timedOut ? 'Sarvam transcription timed out after 20 seconds. Try a shorter recording.' : 'Unable to reach Sarvam transcription. Check the server connection and try again.',
      providerStatus: status,
    });
  }
});

app.post('/api/translate', async (req, res) => {
  const sessionId = sessionLabel(req);
  const requestController = new AbortController();
  req.on('aborted', () => requestController.abort());
  res.on('close', () => { if (!res.writableEnded) requestController.abort(); });
  if (!hasSarvamKey()) return res.status(503).json({ error: 'SARVAM_API_KEY is not configured on the backend. Add it to the server environment and restart Suniye.', providerStatus: 503 });
  const { input, targetLanguageCode, sourceLanguageCode = 'auto' } = req.body || {};
  if (typeof input !== 'string' || !input.trim()) return res.status(400).json({ error: 'Enter announcement text to translate.', providerStatus: 400 });
  if (input.length > 1000) return res.status(400).json({ error: 'Announcement text must be 1,000 characters or less.', providerStatus: 400 });
  if (typeof targetLanguageCode !== 'string' || !targetLanguageCode) return res.status(400).json({ error: 'Choose a supported target language.', providerStatus: 400 });

  try {
    const response = await fetch('https://api.sarvam.ai/translate', {
      method: 'POST',
      headers: { 'api-subscription-key': process.env.SARVAM_API_KEY, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        input,
        source_language_code: sourceLanguageCode || 'auto',
        target_language_code: targetLanguageCode,
        model: 'mayura:v1',
        mode: 'formal',
        numerals_format: 'international',
      }),
      signal: AbortSignal.any([requestController.signal, AbortSignal.timeout(20000)]),
    });
    const { payload, raw } = await readProviderResponse(response);
    if (!response.ok) {
      const message = providerError(payload, 'Sarvam translation failed.');
      const requestId = payload?.error?.request_id || payload?.request_id || null;
      console.error(`[suniye] Mayura failed session=${sessionId} status=${response.status} code=${payload?.error?.code || 'unknown'} requestId=${requestId || 'none'} message=${message}`);
      return res.status(response.status).json({ error: message, providerStatus: response.status, providerCode: payload?.error?.code || null, requestId });
    }
    if (typeof payload.translated_text !== 'string' || !payload.translated_text.trim()) {
      console.error(`[suniye] Mayura returned an empty translation session=${sessionId} status=${response.status}`);
      return res.status(502).json({ error: 'Sarvam returned an empty translation.', providerStatus: response.status });
    }
    console.info(`[suniye] Mayura succeeded session=${sessionId} status=${response.status} source=${payload.source_language_code || 'unknown'} target=${targetLanguageCode} requestId=${payload.request_id || 'none'}`);
    return res.json({ translatedText: payload.translated_text, sourceLanguageCode: payload.source_language_code || null, requestId: payload.request_id || null });
  } catch (error) {
    const timedOut = error?.name === 'TimeoutError' || error?.name === 'AbortError';
    const status = timedOut ? 504 : 502;
    if (requestController.signal.aborted) return;
    console.error(`[suniye] Mayura request failed session=${sessionId} status=${status} type=${error?.name || 'unknown'}`);
    return res.status(status).json({
      error: timedOut ? 'Sarvam translation timed out after 20 seconds.' : 'Unable to reach Sarvam translation. Check the server connection and try again.',
      providerStatus: status,
    });
  }
});

app.use((error, _req, res, next) => {
  if (res.headersSent) return next(error);
  if (error instanceof multer.MulterError) {
    const status = error.code === 'LIMIT_FILE_SIZE' ? 413 : 400;
    const message = error.code === 'LIMIT_FILE_SIZE'
      ? ((process.env.VERCEL || process.env.SUNIYE_SERVERLESS) ? 'Audio file is too large for this Vercel deployment. Choose a recording under 4 MB.' : 'Audio file is too large. Choose a recording under 20 MB.')
      : 'Audio upload could not be read.';
    console.warn(`[suniye] request rejected status=${status} type=${error.code}`);
    return res.status(status).json({ error: message, providerStatus: status });
  }
  console.warn(`[suniye] request rejected status=400 type=${error?.name || 'unknown'}`);
  return res.status(400).json({ error: 'Request could not be processed. Check the audio file or translation text and try again.', providerStatus: 400 });
});

export const server = http.createServer(app);
const upgradedSockets = new Set();
server.on('upgrade', (browserRequest, browserSocket, head) => {
  if (browserRequest.url?.split('?')[0] !== '/api/transcribe-stream') {
    browserSocket.destroy();
    return;
  }
  const sessionCandidate = new URL(browserRequest.url, 'http://localhost').searchParams.get('client_session_id') || '';
  const sessionId = /^\d{1,12}$/.test(sessionCandidate) ? sessionCandidate : 'unknown';
  const origin = browserRequest.headers.origin;
  if (!isAllowedOrigin(origin, browserRequest.headers.host)) {
    console.warn(`[suniye] websocket rejected session=${sessionId} status=403 reason=origin_not_allowed origin=${origin}`);
    browserSocket.end('HTTP/1.1 403 Forbidden\r\nConnection: close\r\n\r\n');
    return;
  }
  upgradedSockets.add(browserSocket);
  browserSocket.once('close', () => upgradedSockets.delete(browserSocket));
  if (!hasSarvamKey()) {
    console.warn(`[suniye] websocket unavailable session=${sessionId} status=503 reason=api_key_not_configured`);
    browserSocket.end('HTTP/1.1 503 Service Unavailable\r\nConnection: close\r\n\r\n');
    return;
  }
  const browserKey = browserRequest.headers['sec-websocket-key'];
  if (browserRequest.headers.upgrade?.toLowerCase() !== 'websocket' || !browserKey) {
    browserSocket.end('HTTP/1.1 400 Bad Request\r\nConnection: close\r\n\r\n');
    return;
  }
  const params = new URLSearchParams({
    language_code: 'auto', model: 'saaras:v4', stream_type: 'balanced', mode: 'transcribe',
    encoding: 'linear16', sample_rate: '16000', endpointing: 'vad',
    threshold: '0.3', silence_duration_ms: '800', prefix_padding_ms: '300', min_speech_duration_ms: '250',
  });
  const upstreamKey = randomBytes(16).toString('base64');
  const upstream = https.request({
    hostname: 'api.sarvam.ai', port: 443, method: 'GET',
    path: `/speech-to-text-realtime/ws?${params}`,
    headers: {
      Connection: 'Upgrade', Upgrade: 'websocket', 'Sec-WebSocket-Version': '13',
      'Sec-WebSocket-Key': upstreamKey, 'api-subscription-key': process.env.SARVAM_API_KEY,
    },
  });
  browserSocket.on('close', () => upstream.destroy());
  browserSocket.on('error', () => upstream.destroy());
  const failHandshake = (status, reason) => {
    if (!browserSocket.destroyed) browserSocket.end(`HTTP/1.1 ${status} ${reason}\r\nConnection: close\r\n\r\n`);
  };
  upstream.on('upgrade', (response, upstreamSocket, upstreamHead) => {
    if (response.statusCode !== 101) {
      upstreamSocket.destroy();
      failHandshake(502, 'Bad Gateway');
      return;
    }
    const browserAccept = createHash('sha1').update(`${browserKey}258EAFA5-E914-47DA-95CA-C5AB0DC85B11`).digest('base64');
    const headers = ['HTTP/1.1 101 Switching Protocols', 'Upgrade: websocket', 'Connection: Upgrade', `Sec-WebSocket-Accept: ${browserAccept}`];
    for (let i = 0; i < response.rawHeaders.length; i += 2) {
      const name = response.rawHeaders[i], lower = name.toLowerCase();
      if (['upgrade', 'connection', 'sec-websocket-accept', 'sec-websocket-protocol', 'sec-websocket-extensions'].includes(lower)) continue;
      headers.push(`${name}: ${response.rawHeaders[i + 1]}`);
    }
    browserSocket.write(`${headers.join('\r\n')}\r\n\r\n`);
    if (head.length) upstreamSocket.write(head);
    if (upstreamHead.length) browserSocket.write(upstreamHead);
    let clientBytes = 0, providerBytes = 0, nextClientLog = 1, nextProviderLog = 1;
    browserSocket.on('data', chunk => {
      clientBytes += chunk.length;
      if (clientBytes >= nextClientLog * 32768) {
        console.info(`[suniye] realtime audio stream bytes session=${sessionId} clientToSarvam=${clientBytes}`);
        nextClientLog = Math.floor(clientBytes / 32768) + 1;
      }
    });
    upstreamSocket.on('data', chunk => {
      providerBytes += chunk.length;
      if (providerBytes >= nextProviderLog * 1024) {
        console.info(`[suniye] realtime provider stream bytes session=${sessionId} sarvamToClient=${providerBytes}`);
        nextProviderLog = Math.floor(providerBytes / 1024) + 1;
      }
    });
    browserSocket.pipe(upstreamSocket);
    upstreamSocket.pipe(browserSocket);
    browserSocket.on('error', () => upstreamSocket.destroy());
    upstreamSocket.on('error', () => browserSocket.destroy());
    browserSocket.on('close', () => upstreamSocket.destroy());
    upstreamSocket.on('close', () => browserSocket.destroy());
    console.info(`[suniye] websocket upstream connected session=${sessionId} model=saaras:v4 language=auto streamType=balanced encoding=linear16 sampleRate=16000`);
    browserSocket.on('close', () => console.info(`[suniye] websocket browser closed session=${sessionId} clientToSarvamBytes=${clientBytes} sarvamToClientBytes=${providerBytes}`));
    upstreamSocket.on('close', () => console.info(`[suniye] websocket upstream closed session=${sessionId} clientToSarvamBytes=${clientBytes} sarvamToClientBytes=${providerBytes}`));
  });
  upstream.on('response', response => {
    const bodyChunks = [];
    let bodyBytes = 0;
    response.on('data', chunk => {
      if (bodyBytes >= 8192) return;
      const bounded = chunk.subarray(0, 8192 - bodyBytes);
      bodyChunks.push(bounded);
      bodyBytes += bounded.length;
    });
    response.on('end', () => {
      const body = Buffer.concat(bodyChunks).toString('utf8');
      let payload = {};
      try { payload = JSON.parse(body); } catch {}
      const message = providerError(payload, 'No structured provider error detail');
      const code = payload?.error?.code || payload?.code || 'unknown';
      const requestId = payload?.error?.request_id || payload?.request_id || 'none';
      console.warn(`[suniye] websocket upstream rejected session=${sessionId} status=${response.statusCode || 'unknown'} statusText=${String(response.statusMessage || '').slice(0, 100)} code=${code} requestId=${requestId} bodyBytes=${bodyBytes} message=${message}`);
      failHandshake(502, 'Bad Gateway');
    });
    response.resume();
  });
  upstream.on('error', error => {
    console.warn(`[suniye] websocket upstream failed session=${sessionId} type=${error?.code || error?.name || 'unknown'}`);
    failHandshake(502, 'Bad Gateway');
  });
  browserSocket.on('error', () => upstream.destroy());
  upstream.end();
});
const port = Number(process.env.PORT) || 8787;
const isDirectRun = process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isDirectRun) {
  server.listen(port, '0.0.0.0', () => {
    console.info(`[suniye] API listening on 0.0.0.0:${port}; Sarvam key configured=${hasSarvamKey()}`);
  });

  function shutdown(signal) {
    console.info(`[suniye] received ${signal}; closing HTTP server`);
    for (const socket of upgradedSockets) socket.end();
    server.close(error => {
      if (error) {
        console.error(`[suniye] server shutdown error type=${error.name || 'unknown'}`);
        process.exitCode = 1;
      }
    });
    const forceExit = setTimeout(() => {
      console.warn('[suniye] graceful shutdown timed out; forcing exit');
      process.exit(1);
    }, 10000);
    forceExit.unref();
  }

  process.on('SIGTERM', () => shutdown('SIGTERM'));
  process.on('SIGINT', () => shutdown('SIGINT'));
}

export default server;
