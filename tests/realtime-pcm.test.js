import test from 'node:test';
import assert from 'node:assert/strict';
import {
  REALTIME_PCM_FRAME_BYTES,
  collectPcmFrames,
  linear16ToBase64,
  resampleToLinear16,
} from '../src/realtime-pcm.js';

test('resamples continuous browser audio to mono 16 kHz linear16 PCM', () => {
  const samples = new Float32Array(4800);
  samples.fill(0.5);
  const pcm = resampleToLinear16(samples, 48000, 16000, { sourceTotal: 0, targetTotal: 0, previousSample: 0 });
  assert.equal(pcm.byteLength, 3200); // 100 ms at 16 kHz, 16-bit mono.
  assert.equal(new DataView(pcm.buffer).getInt16(0, true), 16383);
  assert.equal(new DataView(pcm.buffer).getInt16(pcm.byteLength - 2, true), 16383);
});

test('combines small ScriptProcessor outputs into complete 100 ms Saaras frames without dropping PCM', () => {
  const resampler = { sourceTotal: 0, targetTotal: 0, previousSample: 0 };
  let pending = new Uint8Array(0);
  const frames = [];
  let totalPcmBytes = 0;

  for (let i = 0; i < 6; i++) {
    const pcm = resampleToLinear16(new Float32Array(2048), 48000, 16000, resampler);
    totalPcmBytes += pcm.byteLength;
    const collected = collectPcmFrames(pending, pcm);
    pending = collected.remainder;
    frames.push(...collected.frames);
  }

  assert.equal(REALTIME_PCM_FRAME_BYTES, 3200);
  assert.ok(frames.length >= 2);
  assert.ok(frames.every(frame => frame.byteLength === 3200));
  assert.equal(frames.reduce((total, frame) => total + frame.byteLength, pending.byteLength), totalPcmBytes);
  assert.ok(pending.byteLength < REALTIME_PCM_FRAME_BYTES);
  assert.equal(atob(linear16ToBase64(frames[0])).length, REALTIME_PCM_FRAME_BYTES);
});
