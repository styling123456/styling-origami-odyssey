import test from 'node:test';
import assert from 'node:assert/strict';
import { createAudio } from '../dist/audio.js';

class Parameter {
  constructor(value = 0) { this.value = value; this.changes = []; }
  record(method, value, time) { this.value = value; this.changes.push({ method, value, time }); }
  setValueAtTime(v, t) { this.record('set', v, t); }
  linearRampToValueAtTime(v, t) { this.record('linear', v, t); }
  exponentialRampToValueAtTime(v, t) { this.record('exp', v, t); }
  setTargetAtTime(v, t) { this.record('target', v, t); }
  cancelScheduledValues() {}
}

class AudioNodeStub {
  constructor() {
    for (const name of ['gain', 'frequency', 'Q', 'threshold', 'knee', 'ratio', 'attack', 'release']) {
      this[name] = new Parameter();
    }
  }
  connect(node) { this.output = node; return node; }
  disconnect() { this.disconnected = true; }
  start(...args) { this.started = args; }
  stop(...args) { this.stopped = args; }
}

function setup(t) {
  const contexts = [];
  class Context extends EventTarget {
    constructor() {
      super();
      this.currentTime = 0;
      this.state = 'suspended';
      this.sampleRate = 24000;
      this.destination = new AudioNodeStub();
      this.buffers = [];
      this.oscillators = [];
      this.gains = [];
      contexts.push(this);
    }
    async resume() { this.state = 'running'; this.dispatchEvent(new Event('statechange')); }
    createGain() { const n = new AudioNodeStub(); this.gains.push(n); return n; }
    createBufferSource() { const n = new AudioNodeStub(); this.buffers.push(n); return n; }
    createOscillator() { const n = new AudioNodeStub(); this.oscillators.push(n); return n; }
    createDynamicsCompressor() { return new AudioNodeStub(); }
    createBiquadFilter() { return new AudioNodeStub(); }
    createBuffer(channels, length, sampleRate) {
      const data = new Float32Array(length);
      return { duration: length / sampleRate, sampleRate, getChannelData: () => data };
    }
  }
  const doc = new EventTarget();
  doc.hidden = false;
  for (const [key, value] of [['AudioContext', Context], ['document', doc]]) {
    const original = Object.getOwnPropertyDescriptor(globalThis, key);
    Object.defineProperty(globalThis, key, { configurable: true, writable: true, value });
    t.after(() => {
      if (original) Object.defineProperty(globalThis, key, original);
      else delete globalThis[key];
    });
  }
  return { contexts, doc };
}

const loops = ctx => ctx.buffers.filter(n => n.loop);
const liveLoops = ctx => loops(ctx).filter(n => n.started && !n.stopped);

test('a gesture starts one loop and pause or background resumes the same musical position', async t => {
  const { contexts, doc } = setup(t);
  const audio = createAudio();
  audio.setScene('play', 1);
  assert.equal(contexts.length, 0);
  await audio.unlock();
  const [ctx] = contexts;
  const [first] = liveLoops(ctx);
  assert.ok(first);
  await audio.unlock();
  audio.setScene('play', 1);
  assert.equal(loops(ctx).length, 1);
  ctx.currentTime = 2.5;
  audio.setScene('paused');
  assert.equal(liveLoops(ctx).length, 0);
  ctx.currentTime = 8;
  audio.setScene('play');
  assert.equal(liveLoops(ctx)[0].started[1], 2.5);
  doc.hidden = true;
  doc.dispatchEvent(new Event('visibilitychange'));
  assert.equal(liveLoops(ctx).length, 0);
  doc.hidden = false;
  doc.dispatchEvent(new Event('visibilitychange'));
  assert.equal(liveLoops(ctx).length, 1);
  assert.equal(liveLoops(ctx)[0].buffer, first.buffer);
});

test('the four chapters have distinct, bounded, non-silent looping scores', async t => {
  const { contexts } = setup(t);
  const audio = createAudio();
  audio.setScene('play', 0);
  await audio.unlock();
  const [ctx] = contexts;
  const signatures = new Set();
  for (let chapter = 0; chapter < 4; chapter++) {
    audio.setScene('play', chapter);
    const [track] = liveLoops(ctx);
    assert.ok(track.buffer.duration > 15);
    const samples = track.buffer.getChannelData(0);
    let peak = 0;
    let energy = 0;
    for (const v of samples) { peak = Math.max(peak, Math.abs(v)); energy += v * v; }
    assert.ok(peak > 0.15 && peak < 1);
    assert.ok(energy / samples.length > 0.0003);
    signatures.add(samples.slice(5000, 5003).join(','));
    assert.equal(liveLoops(ctx).length, 1);
  }
  assert.equal(signatures.size, 4);
});

test('sound effects and music can be muted independently and star bursts are rate limited', async t => {
  const { contexts } = setup(t);
  const audio = createAudio();
  audio.setScene('play', 0);
  await audio.unlock();
  const [ctx] = contexts;
  audio.setMix({ muted: false, music: false, sfx: true });
  assert.equal(liveLoops(ctx).length, 0);
  for (let i = 1; i < 100; i++) audio.play('star', i);
  const starNotes = ctx.oscillators.length;
  assert.ok(starNotes > 0 && starNotes <= 3);
  audio.setMix({ muted: false, music: true, sfx: false });
  assert.equal(liveLoops(ctx).length, 1);
  audio.play('jump');
  assert.equal(ctx.oscillators.length, starNotes);
  audio.setMix({ muted: true, music: true, sfx: true });
  assert.equal(liveLoops(ctx).length, 0);
  audio.play('double');
  assert.equal(ctx.oscillators.length, starNotes);
});

test('every action schedules a distinct sound gesture and critical cues duck the music', async t => {
  const { contexts } = setup(t);
  const audio = createAudio();
  audio.setScene('play', 2);
  await audio.unlock();
  const [ctx] = contexts;
  const effects = ['jump', 'double', 'land', 'star', 'key', 'box', 'item', 'spring', 'stomp', 'dash', 'fire', 'warning',
    'fallbomb', 'blast', 'shield', 'win', 'respawn', 'check', 'balloon', 'dodge', 'bridge', 'break', 'timeout'];
  const gestures = new Set();
  for (const type of effects) {
    const osc = ctx.oscillators.length;
    const src = ctx.buffers.length;
    ctx.currentTime += 2;
    audio.play(type, 4);
    const scheduled = [...ctx.oscillators.slice(osc), ...ctx.buffers.slice(src)];
    assert.ok(scheduled.length, type);
    assert.ok(scheduled.every(n => n.started && n.stopped), type);
    gestures.add(scheduled.map(n => [n.type, n.frequency.changes.map(x => x.value), n.stopped[0] - ctx.currentTime]).join('/'));
    // Finished Web Audio sources free the bounded voice pool in a real context.
    for (const n of scheduled) n.onended?.();
  }
  assert.equal(gestures.size, effects.length);
  assert.ok(ctx.gains.some(g => g.gain.changes.some(c => c.value > 0 && c.value < 0.55)
    && g.gain.changes.some(c => c.value === 1)));
});

test('a failed optional soundtrack download leaves the generated score playable', async t => {
  const { contexts } = setup(t);
  t.mock.method(globalThis, 'fetch', async () => { throw new Error('offline'); });
  const audio = createAudio({ musicUrl: './missing.mp3' });
  await audio.unlock();
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(liveLoops(contexts[0]).length, 1);
});
