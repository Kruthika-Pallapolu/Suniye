import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { normalizeSarvamRealtimeEvent } from '../src/sarvam-realtime.js';

const source = await readFile(new URL('../src/main.jsx', import.meta.url), 'utf8');
const server = await readFile(new URL('../server/index.js', import.meta.url), 'utf8');
const vite = await readFile(new URL('../vite.config.js', import.meta.url), 'utf8');
const packageJson = JSON.parse(await readFile(new URL('../package.json', import.meta.url), 'utf8'));
const envExample = await readFile(new URL('../.env.example', import.meta.url), 'utf8');
const readme = await readFile(new URL('../README.md', import.meta.url), 'utf8');

test('normalizes Saaras partial/final event payloads', () => {
  assert.deepEqual(normalizeSarvamRealtimeEvent({ event: 'transcript.partial', text: 'Bus number', language: 'te-IN' }), {
    event: 'transcript.partial', text: 'Bus number', language: 'te-IN',
  });
  const nested = normalizeSarvamRealtimeEvent(JSON.stringify({ type: 'transcript.partial', data: { transcript: { text: 'Bus number 64' }, language_code: 'en-IN' } }));
  assert.equal(nested.event, 'transcript.partial');
  assert.equal(nested.text, 'Bus number 64');
  assert.equal(nested.language, 'en-IN');
});

test('partial events update the live feed before final handling and never match', () => {
  const partialStart = source.indexOf("if(event.event==='transcript.partial')");
  const finalStart = source.indexOf("if(event.event==='transcript.final')", partialStart);
  const partial = source.slice(partialStart, finalStart);
  assert.notEqual(partialStart, -1);
  assert.match(partial, /updateLiveTranscript\(item\.id/);
  assert.match(partial, /transcript:partial/);
  assert.doesNotMatch(partial, /processAnnouncement|translateText|notification triggered/);
  assert.match(source, /item\.streaming&&item\.transcript\?'LIVE PARTIAL'/);
  assert.match(source, /\{item\.transcript\}/);
});

test('final events are committed immediately and routed into announcement handling', () => {
  const finalStart = source.indexOf("if(event.event==='transcript.final')");
  const processStart = source.indexOf('async function processAnnouncement(item)');
  const translateStart = source.indexOf('await translateText(', processStart);
  const immediateActivity = source.indexOf('setHistory(current=>[capturedEntry', processStart);
  assert.notEqual(finalStart, -1);
  assert(source.indexOf('processAnnouncement({text:transcript', finalStart) > finalStart);
  assert(immediateActivity > processStart && immediateActivity < translateStart);
  assert.match(source.slice(processStart, translateStart), /pending:true/);
});

test('Sarvam realtime PCM streams continuously through the WebSocket proxy', () => {
  assert.match(source, /socket\.send\(JSON\.stringify\(\{event:'audio_input',audio\}\)\)/);
  assert.match(source, /pendingRealtimeAudioRef\.current\.push\(audio\)/);
  assert.match(source, /createScriptProcessor\(2048,1,1\)/);
  assert.match(source, /resampleToLinear16\(frame,capture\.sampleRate,16000/);
  assert.match(source, /encoding=linear16/);
  assert.match(source, /await connectSarvamRealtime\(sessionId,runId\)/);
  assert.match(server, /browserSocket\.pipe\(upstreamSocket\);\s*upstreamSocket\.pipe\(browserSocket\)/);
  assert.match(vite, /target:'http:\/\/127\.0\.0\.1:8787',ws:true/);
});

test('Sarvam is the only live speech engine and missing configuration fails visibly', () => {
  const start = source.indexOf('async function startListeningSession()');
  const end = source.indexOf('function endListeningSession(', start);
  const startup = source.slice(start, end);
  assert(start >= 0 && end > start);
  assert(startup.indexOf("fetch(apiUrl('/api/status')") < startup.indexOf('requestMicrophone('));
  assert.match(startup, /if\(!availability\.sarvamConfigured\)throw Error\('Sarvam is not configured/);
  assert.match(startup, /await startContinuousCapture\(stream,sessionId,runId\)/);
  assert.match(startup, /setState\('listening'\)/);
  assert.doesNotMatch(startup, /local|Whisper|fallback/i);
  assert.match(source, /startContinuousCapture\(stream,sessionId,runId\)/);
  assert.doesNotMatch(source, /local-whisper|selectSpeechEngine|processSegmentQueue|segmentQueueRef/);
  assert.match(server, /if \(!hasSarvamKey\(\)\) return res\.status\(503\)/);
  assert.match(server, /engine: sarvamConfigured \? 'sarvam' : 'unavailable'/);
  assert.match(server, /if \(!hasSarvamKey\(\)\) \{[\s\S]*websocket unavailable[\s\S]*status=503/);
  assert.doesNotMatch(server, /LOCAL_ASR_URL|localAsrStatus|transcribeWithLocalWhisper/);
  assert.match(source, /VITE_API_BASE_URL/);
  assert.match(source, /fetch\(apiUrl\('\/api\/translate'\)/);
  assert.match(source, /new WebSocket\(socketUrl\.toString\(\)\)/);
  assert.match(server, /SUNIYE_ALLOWED_ORIGINS/);
  assert.match(server, /websocket rejected session=\$\{sessionId\} status=403 reason=origin_not_allowed/);
  assert.match(source, /base\.protocol=base\.protocol==='https:'\?'wss:'\:'ws:'/);
  assert.match(packageJson.scripts.dev, /concurrently/);
  assert.match(packageJson.scripts['dev:frontend'], /vite/);
  assert.match(packageJson.scripts['dev:backend'], /node server\/index\.js/);
  assert.match(vite, /target:'http:\/\/127\.0\.0\.1:8787',ws:true/);
  assert.match(envExample, /^SARVAM_API_KEY=$/m);
  assert.doesNotMatch(envExample, /SUNIYE_PORT|VITE_SARVAM/);
  assert.match(readme, /npm run dev/);
  assert.match(readme, /npm run server/);
  assert.match(readme, /VITE_API_BASE_URL/);
});

test('session startup is single-flight, shares the same capture path across environments, and stop releases its guard', () => {
  const start = source.indexOf('async function startListeningSession()');
  const end = source.indexOf('function endListeningSession(', start);
  const startup = source.slice(start, end);
  const setupStart = source.indexOf('function beginListeningSession()');
  const setupEnd = source.indexOf('function stop(){', setupStart);
  const setup = source.slice(setupStart, setupEnd);
  assert.match(startup, /if\(sessionStartPendingRef\.current\|\|sessionRunningRef\.current\)/);
  assert.match(startup, /await requestMicrophone\(/);
  assert.match(startup, /await startContinuousCapture\(stream,sessionId,runId\)/);
  assert.match(startup, /sessionStartPendingRef\.current=false;\s*setState\('listening'\)/);
  assert.match(setup, /env==='Railway Station'.*railwayPrefs\.trainNumber.*railwayPrefs\.destination/s);
  assert.match(setup, /setStep\(3\);void startListeningSession\(\)/);
  const stop = source.slice(end, source.indexOf('async function translateText(', end));
  assert.match(stop, /sessionStartPendingRef\.current=false/);
  assert.match(stop, /sessionControllerRef\.current\?\.abort\(\)/);
  assert.match(stop, /realtimeSocket\.close\(\)/);
  assert.match(stop, /stream\?\.getTracks\(\)\.forEach\(track=>track\.stop\(\)\)/);
});

test('Stop closes the active realtime session and never submits audio for transcription', () => {
  const stopStart = source.indexOf('function endListeningSession(');
  const stopEnd = source.indexOf('async function translateText(', stopStart);
  const stop = source.slice(stopStart, stopEnd);
  assert.match(stop, /sessionControllerRef\.current\?\.abort\(\)/);
  assert.match(stop, /realtimeSocket\.close\(\)/);
  assert.match(stop, /stream\?\.getTracks\(\)\.forEach\(track=>track\.stop\(\)\)/);
  assert.doesNotMatch(stop, /transcribeAnnouncement\(/);
});
