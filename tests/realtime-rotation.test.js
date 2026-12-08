import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import {
  decideSocketRotation,
  VERCEL_SOCKET_FORCE_ROTATION_MS,
  VERCEL_SOCKET_ROTATION_MS,
  VERCEL_SOCKET_ROTATION_RETRY_MS,
} from '../src/realtime-rotation.js';

const main = await readFile(new URL('../src/main.jsx', import.meta.url), 'utf8');

test('an active transcript retries shortly after the 240-second rotation deadline', () => {
  const start = 10_000;
  const rotationAt = start + VERCEL_SOCKET_ROTATION_MS;
  const forceAt = start + VERCEL_SOCKET_FORCE_ROTATION_MS;

  const first = decideSocketRotation(rotationAt, rotationAt, forceAt, true);
  assert.deepEqual(first, { action: 'wait', delayMs: 1_500 });

  const second = decideSocketRotation(rotationAt + first.delayMs, rotationAt, forceAt, true);
  assert.deepEqual(second, { action: 'wait', delayMs: 1_500 });
  assert.ok(second.delayMs <= VERCEL_SOCKET_ROTATION_RETRY_MS);

  const lastRetryAt = forceAt - 100;
  const finalWait = decideSocketRotation(lastRetryAt, rotationAt, forceAt, true);
  assert.deepEqual(finalWait, { action: 'wait', delayMs: 100 });
  assert.deepEqual(decideSocketRotation(forceAt, rotationAt, forceAt, true), { action: 'rotate', delayMs: 0 });
  assert.ok(VERCEL_SOCKET_FORCE_ROTATION_MS < 300_000);
});

test('an idle transcript rotates immediately at the planned deadline', () => {
  assert.deepEqual(
    decideSocketRotation(VERCEL_SOCKET_ROTATION_MS, VERCEL_SOCKET_ROTATION_MS, VERCEL_SOCKET_FORCE_ROTATION_MS, false),
    { action: 'rotate', delayMs: 0 },
  );
});

test('rotation keeps capture active, bounds retries, and flushes queued PCM in FIFO order', () => {
  const rotationStart = main.indexOf('function scheduleVercelSocketRotation(');
  const rotationEnd = main.indexOf('async function transcribe(', rotationStart);
  const rotation = main.slice(rotationStart, rotationEnd);
  const connectStart = main.indexOf('function connectSarvamRealtime(');
  const connectEnd = main.indexOf('function scheduleVercelSocketRotation(', connectStart);
  const connect = main.slice(connectStart, connectEnd);
  const audioStart = main.indexOf('function handleContinuousAudioFrame(');
  const audioEnd = main.indexOf('async function startContinuousCapture(', audioStart);
  const audio = main.slice(audioStart, audioEnd);

  assert.match(rotation, /clearTimeout\(realtimeRotationRef\.current\)/);
  assert.match(rotation, /realtimeSocketRef\.current!==socket/);
  assert.match(rotation, /decideSocketRotation\(Date\.now\(\),rotationDeadline,forceDeadline,activeTranscript\)/);
  assert.doesNotMatch(rotation, /waitMs\+5000|Math\.min\(waitMs/);
  assert.doesNotMatch(rotation, /continuousStreamRef\.current=null|track\.stop\(\)/);
  assert.match(audio, /pendingRealtimeAudioRef\.current\.push\(audio\)/);
  assert.match(connect, /const backlog=pendingRealtimeAudioRef\.current\.splice\(0\);\s*for\(const audio of backlog\)\{socket\.send/);
});
