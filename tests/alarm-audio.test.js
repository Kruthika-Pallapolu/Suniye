import test from 'node:test';
import assert from 'node:assert/strict';
import { scheduleAlarmPattern, scheduleSelectedAlarmPattern } from '../src/alarm-audio.js';

function fakeAudioContext(state = 'running') {
  const calls = [];
  const context = {
    state,
    currentTime: 10,
    destination: {},
    createOscillator() {
      const oscillator = { frequency: { set value(value) { calls.push(['frequency', value]); } }, connect() {}, start(time) { calls.push(['start', time]); }, stop(time) { calls.push(['stop', time]); } };
      return oscillator;
    },
    createGain() {
      const gain = { gain: {
        setValueAtTime(value, time) { calls.push(['setGain', value, time]); },
        exponentialRampToValueAtTime(value, time) { calls.push(['rampGain', value, time]); },
      }, connect() {} };
      return gain;
    },
  };
  return { context, calls };
}

test('alarm schedules a sharp, high-gain repeating pattern for non-chime sounds', () => {
  const { context, calls } = fakeAudioContext();
  const sound = { id: 'urgent', wave: 'square', notes: [[960, 0.13, 0.1], [740, 0.13, 0.1]] };
  const result = scheduleAlarmPattern(context, sound);
  assert.equal(result.status, 'played');
  assert.equal(result.nodes.length, 2);
  assert.equal(result.durationMs, 460);
  const attackTimes = calls.filter(call => call[0] === 'rampGain' && call[1] === 0.92).map(call => call[2]);
  assert.equal(attackTimes.length, 2);
  assert.ok(Math.abs(attackTimes[0] - 10.008) < 0.000001);
  assert.ok(Math.abs(attackTimes[1] - 10.238) < 0.000001);
});

test('gentle chime retains a lower selected tone gain', () => {
  const { context, calls } = fakeAudioContext();
  scheduleAlarmPattern(context, { id: 'chime', wave: 'sine', notes: [[659, 0.22, 0.1]] });
  assert.ok(calls.some(call => call[0] === 'rampGain' && call[1] === 0.78));
});

test('alarm does not schedule audio while the browser context is suspended', () => {
  const { context } = fakeAudioContext('suspended');
  const result = scheduleAlarmPattern(context, { id: 'urgent', wave: 'square', notes: [[960, 0.13, 0.1]] });
  assert.deepEqual(result, { status: 'blocked', nodes: [], durationMs: 0 });
});

test('selected sound is the sound scheduled for both alert and preview playback paths', () => {
  const { context, calls } = fakeAudioContext();
  const sounds = [
    { id: 'soft', wave: 'sine', notes: [[440, 0.1, 0.02]] },
    { id: 'selected', wave: 'square', notes: [[880, 0.2, 0.03]] },
  ];
  const result = scheduleSelectedAlarmPattern(context, sounds, 'selected');
  assert.equal(result.status, 'played');
  assert.equal(result.durationMs, 230);
  assert.equal(calls.filter(call => call[0] === 'start').length, 1);
  assert.ok(calls.some(call => call[0] === 'frequency' && call[1] === 880));
});
