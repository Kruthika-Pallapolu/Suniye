import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { normalizeSarvamRealtimeEvent } from '../src/sarvam-realtime.js';

const source = await readFile(new URL('../src/main.jsx', import.meta.url), 'utf8');
const server = await readFile(new URL('../server/index.js', import.meta.url), 'utf8');
const vite = await readFile(new URL('../vite.config.js', import.meta.url), 'utf8');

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

test('final events enter session activity immediately before async translation', () => {
  const finalStart = source.indexOf("if(event.event==='transcript.final')");
  const processStart = source.indexOf('async function processAnnouncement(item)');
  const translateStart = source.indexOf('await translateText(', processStart);
  const immediateActivity = source.indexOf('setHistory(current=>[capturedEntry', processStart);
  assert.notEqual(finalStart, -1);
  assert(source.indexOf('processAnnouncement({text:transcript', finalStart) > finalStart);
  assert(immediateActivity > processStart && immediateActivity < translateStart);
  assert.match(source.slice(processStart, translateStart), /pending:true/);
  assert.match(source.slice(processStart), /existing\.id===activityId\?entry:existing/);
});

test('PCM chunks stream while session is active and Vite relays WebSockets', () => {
  assert.match(source, /socket\.send\(JSON\.stringify\(\{event:'audio_input',audio\}\)\)/);
  assert.match(source, /pendingRealtimeAudioRef\.current\.push\(audio\)/);
  assert.match(source, /for\(const audio of backlog\)\{socket\.send\(JSON\.stringify\(\{event:'audio_input',audio\}\)\)/);
  assert.match(source, /createScriptProcessor\(2048,1,1\)/);
  assert.match(source, /REST fallback disabled/);
  assert.doesNotMatch(source, /using sequential REST fallback/);
  assert.match(server, /browserSocket\.pipe\(upstreamSocket\);\s*upstreamSocket\.pipe\(browserSocket\)/);
  assert.match(vite, /target:'http:\/\/127\.0\.0\.1:8787',ws:true/);
});

test('unconfigured Saaras is identified before opening the microphone', () => {
  const start = source.indexOf('async function startListeningSession()');
  const end = source.indexOf('function endListeningSession(', start);
  const startup = source.slice(start, end);
  assert(start >= 0 && end > start);
  assert(startup.indexOf("fetch('/api/status'") < startup.indexOf('requestMicrophone('));
  assert.match(startup, /if\(!availability\.sarvamConfigured\)throw Error\('Saaras realtime transcription is unavailable because SARVAM_API_KEY is not configured/);
  assert.match(server, /websocket unavailable session=\$\{sessionId\} status=503 reason=api_key_not_configured/);
  assert.match(source, /websocket closed session=\$\{sessionId\} run=\$\{runId\} code=\$\{event\.code\} reason=/);
  assert.match(source, /Check the backend upstream handshake log/);
  assert.match(server, /websocket upstream rejected session=\$\{sessionId\} status=\$\{response\.statusCode/);
});
