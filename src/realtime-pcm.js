export const REALTIME_PCM_FRAME_BYTES = 3200; // 100 ms, 16 kHz, mono, signed 16-bit PCM.

export function resampleToLinear16(samples, sourceRate, targetRate = 16000, state = null) {
  const resampler = state || { sourceTotal: 0, targetTotal: 0, previousSample: 0 };
  const sourceStart = resampler.sourceTotal;
  const targetEnd = Math.floor((sourceStart + samples.length) * targetRate / sourceRate);
  const outputLength = Math.max(0, targetEnd - resampler.targetTotal);
  const bytes = new Uint8Array(outputLength * 2);
  const view = new DataView(bytes.buffer);

  for (let i = 0; i < outputLength; i++) {
    const sourcePosition = (resampler.targetTotal + i) * sourceRate / targetRate;
    const localPosition = sourcePosition - sourceStart;
    const left = Math.floor(localPosition);
    const fraction = localPosition - left;
    const a = left < 0 ? resampler.previousSample : samples[Math.min(left, samples.length - 1)] || 0;
    const b = left + 1 < 0 ? resampler.previousSample : samples[Math.min(left + 1, samples.length - 1)] || 0;
    const value = Math.max(-1, Math.min(1, a + (b - a) * fraction));
    view.setInt16(i * 2, value < 0 ? value * 0x8000 : value * 0x7fff, true);
  }

  resampler.sourceTotal += samples.length;
  resampler.targetTotal = targetEnd;
  resampler.previousSample = samples[samples.length - 1] || 0;
  return bytes;
}

export function collectPcmFrames(pending, incoming, frameBytes = REALTIME_PCM_FRAME_BYTES) {
  if ((pending.length + incoming.length) % 2 !== 0 || frameBytes % 2 !== 0) {
    throw new Error('Realtime linear16 audio must contain complete 16-bit samples.');
  }
  const combined = new Uint8Array(pending.length + incoming.length);
  combined.set(pending);
  combined.set(incoming, pending.length);
  const completeBytes = Math.floor(combined.length / frameBytes) * frameBytes;
  const frames = [];
  for (let offset = 0; offset < completeBytes; offset += frameBytes) {
    frames.push(combined.slice(offset, offset + frameBytes));
  }
  return { frames, remainder: combined.slice(completeBytes) };
}

export function linear16ToBase64(bytes) {
  let binary = '';
  for (let offset = 0; offset < bytes.length; offset += 0x8000) {
    binary += String.fromCharCode(...bytes.subarray(offset, Math.min(offset + 0x8000, bytes.length)));
  }
  return btoa(binary);
}
