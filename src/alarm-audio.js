export function scheduleAlarmPattern(context, sound) {
  if (!context || context.state !== 'running') return { status: 'blocked', nodes: [], durationMs: 0 };
  try {
    let cursor = 0;
    const nodes = [];
    // Keep one oscillator under full scale to avoid clipping, with a very short attack
    // so the alert cuts through ambient noise. Chime remains softer by design.
    const peakGain = sound.id === 'chime' ? 0.78 : 0.92;
    for (const [frequency, duration, gap] of sound.notes) {
      const start = context.currentTime + cursor;
      const oscillator = context.createOscillator();
      const gain = context.createGain();
      oscillator.type = sound.wave;
      oscillator.frequency.value = frequency;
      gain.gain.setValueAtTime(0.0001, start);
      gain.gain.exponentialRampToValueAtTime(peakGain, start + 0.008);
      gain.gain.setValueAtTime(peakGain, start + duration * 0.72);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + duration);
      oscillator.connect(gain);
      gain.connect(context.destination);
      oscillator.start(start);
      oscillator.stop(start + duration);
      nodes.push(oscillator);
      cursor += duration + gap;
    }
    return { status: 'played', nodes, durationMs: cursor * 1000 };
  } catch {
    return { status: 'blocked', nodes: [], durationMs: 0 };
  }
}

export function scheduleSelectedAlarmPattern(context, sounds, soundId) {
  const selected = sounds.find(sound => sound.id === soundId) || sounds[0];
  return selected ? scheduleAlarmPattern(context, selected) : { status: 'blocked', nodes: [], durationMs: 0 };
}
