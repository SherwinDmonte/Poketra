import assert from 'node:assert/strict';

const contexts = [];

class MockAudioParam {
  constructor() {
    this.events = [];
  }

  setValueAtTime(value, time) {
    this.events.push({ method: 'set', value, time });
  }

  linearRampToValueAtTime(value, time) {
    this.events.push({ method: 'linear', value, time });
  }

  exponentialRampToValueAtTime(value, time) {
    this.events.push({ method: 'exponential', value, time });
  }
}

class MockOscillator {
  constructor(context) {
    this.context = context;
    this.frequency = new MockAudioParam();
  }

  connect(target) {
    this.target = target;
  }

  start(time) {
    this.startedAt = time;
    this.context.starts += 1;
  }

  stop(time) {
    this.stoppedAt = time;
    this.context.stops += 1;
  }
}

class MockGain {
  constructor(context) {
    this.context = context;
    this.gain = new MockAudioParam();
  }

  connect(target) {
    this.target = target;
  }
}

class MockAudioContext {
  constructor() {
    this.state = 'suspended';
    this.currentTime = 10;
    this.destination = {};
    this.resumeCalls = 0;
    this.starts = 0;
    this.stops = 0;
    this.gains = [];
    contexts.push(this);
  }

  async resume() {
    this.resumeCalls += 1;
    this.state = 'running';
  }

  createOscillator() {
    return new MockOscillator(this);
  }

  createGain() {
    const gain = new MockGain(this);
    this.gains.push(gain);
    return gain;
  }
}

globalThis.window = { AudioContext: MockAudioContext };

const { playTone } = await import(`../src/utils/sound.js?test=${Date.now()}`);

const lowVolumePlayed = await playTone('click', 0.25);
assert.equal(lowVolumePlayed, true, 'A supported, unlocked context should play');
assert.equal(contexts.length, 1, 'The audio context should be reused');
assert.equal(contexts[0].resumeCalls, 1, 'A suspended context must be resumed');
assert.equal(contexts[0].starts, 1, 'The click oscillator should start');
assert.equal(contexts[0].stops, 1, 'The click oscillator should stop');

const lowPeak = contexts[0].gains[0].gain.events.find(
  (event) => event.method === 'linear',
).value;

const highVolumePlayed = await playTone('click', 0.75);
assert.equal(highVolumePlayed, true);
assert.equal(contexts.length, 1, 'Repeated sounds must not create extra contexts');
assert.equal(contexts[0].resumeCalls, 1, 'A running context should not resume again');

const highPeak = contexts[0].gains[1].gain.events.find(
  (event) => event.method === 'linear',
).value;
assert.ok(
  Math.abs(highPeak / lowPeak - 3) < 0.000001,
  '75% volume should create three times the gain of 25% volume',
);

const mutedPlayed = await playTone('click', 0);
assert.equal(mutedPlayed, false, 'Zero volume should not schedule audio');
assert.equal(contexts[0].starts, 2, 'Muted playback must not start an oscillator');

console.log(
  `Sound engine test passed: context resumed, tones scheduled, and gain scaled ${lowPeak.toFixed(3)} -> ${highPeak.toFixed(3)}.`,
);
