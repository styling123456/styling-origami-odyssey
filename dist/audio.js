// Original 6/8 miniature, “折纸小步舞”. Each number is a scale degree; zero sustains the previous note.
const melody = [
  [3, 0, 5, 6, 5, 3], [2, 0, 3, 5, 0, 0], [6, 0, 8, 7, 5, 3], [4, 0, 3, 2, 0, -1],
  [3, 5, 6, 8, 0, 6], [5, 0, 3, 2, 3, 5], [4, 0, 6, 2, 0, 7], [8, 0, 0, 5, 0, -1],
  [8, 0, 9, 10, 8, 6], [7, 0, 5, 9, 0, 7], [6, 0, 8, 5, 3, 2], [4, 0, 6, 7, 0, -1],
  [8, 6, 5, 3, 0, 5], [6, 0, 4, 2, 3, 4], [5, 0, 3, 2, 0, 7], [8, 0, 0, 1, 0, -1]
];
const harmony = [1, 5, 6, 4, 1, 3, 4, 5, 6, 5, 1, 4, 1, 4, 5, 1];
const major = [0, 2, 4, 5, 7, 9, 11];
const scores = [
  { root: 62, scale: major, tempo: 84, lead: 'felt', pattern: 'home' },
  { root: 62, scale: major, tempo: 106, lead: 'pluck', pattern: 'meadow' },
  { root: 64, scale: [0, 2, 3, 5, 7, 9, 10], tempo: 94, lead: 'reed', pattern: 'forest' },
  { root: 65, scale: major, tempo: 110, lead: 'felt', pattern: 'coast' },
  { root: 61, scale: [0, 2, 4, 6, 7, 9, 11], tempo: 99, lead: 'chime', pattern: 'night' }
];
const sampleRate = 24000;
const tableSize = 2048;
const instruments = {
  pluck: { partials: [1, .42, .19, .08], attack: .006, decay: .26 },
  felt: { partials: [1, .04, .22, .11], attack: .008, decay: .28 },
  reed: { partials: [1, .12, .21, .03, .05], attack: .035, decay: 1.6 },
  chime: { partials: [1, .32, 0, .16, 0, .05], attack: .007, decay: .48 },
  bass: { partials: [1, .24, .04], attack: .012, decay: .34 }
};
for (const instrument of Object.values(instruments)) {
  const sum = instrument.partials.reduce((a, b) => a + b, 0);
  instrument.wave = Float32Array.from({ length: tableSize }, (_, i) => instrument.partials.reduce(
    (v, partial, harmonic) => v + partial * Math.sin((harmonic + 1) * i * 2 * Math.PI / tableSize), 0
  ) / sum);
}

function hertz(midi) { return 440 * 2 ** ((midi - 69) / 12); }

function writeNote(data, time, duration, midi, name, amplitude) {
  const { wave, attack, decay } = instruments[name];
  const frames = Math.round(duration * sampleRate);
  const fadeIn = Math.ceil(attack * sampleRate);
  const fadeOut = Math.min(Math.ceil(.035 * sampleRate), frames >> 1);
  const step = hertz(midi) * tableSize / sampleRate;
  const attenuation = Math.exp(-1 / (decay * sampleRate));
  let dest = Math.round(time * sampleRate) % data.length;
  let phase = 0;
  for (let i = 0; i < frames; i++) {
    const edge = Math.min(1, i / fadeIn, (frames - 1 - i) / fadeOut);
    data[dest] += wave[(phase | 0) & (tableSize - 1)] * amplitude * edge;
    phase += step;
    amplitude *= attenuation;
    if (++dest === data.length) dest = 0;
  }
}

function renderScore(ctx, score) {
  const { root, scale, tempo, lead, pattern } = score;
  const eighth = 60 / (tempo * 3);
  const buffer = ctx.createBuffer(1, Math.round(melody.length * 6 * eighth * sampleRate), sampleRate);
  const data = buffer.getChannelData(0);
  function note(beat, length, degree, octave, voice, volume) {
    const index = degree - 1;
    const midi = root + 12 * (octave + Math.floor(index / 7)) + scale[index % 7];
    writeNote(data, beat * eighth, length * eighth, midi, voice, volume);
  }
  melody.forEach((bar, i) => {
    const start = i * 6;
    const chord = harmony[i];
    bar.forEach((degree, j) => {
      if (degree < 1) return;
      let length = 1;
      while (bar[j + length] === 0) length++;
      note(start + j, length * .94 + .14, degree, 0, lead, j % 3 === 0 ? .34 : .27);
      if (pattern === 'night' && j % 3 === 0) {
        note(start + j + .08, length + .5, degree, 1, 'chime', .055);
      }
    });
    note(start, 2.55, chord, -2, 'bass', .25);
    note(start + 3, 2.3, chord + 4, -2, 'bass', .18);
    note(start + 1, 1.7, chord + 2, -1, 'pluck', .14);
    note(start + 4, 1.6, chord + 4, -1, 'pluck', .13);
    if (pattern === 'coast' || (pattern === 'meadow' && i % 2)) {
      note(start + 2, .75, chord + 4, -1, 'felt', .11);
      note(start + 5, .8, chord + 7, -1, 'pluck', .12);
    }
    if (pattern === 'forest' || pattern === 'night') {
      note(start + 2.05, 2.4, chord + 7, -1, 'chime', .10);
      if (i % 2) note(start + 5.02, 1.75, chord + 4, 0, 'chime', .08);
    }
  });
  return buffer;
}

function makeNoise(ctx) {
  const buffer = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * .65), ctx.sampleRate);
  const data = buffer.getChannelData(0);
  let seed = 617;
  for (let i = 0; i < data.length; i++) {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    data[i] = seed / 2147483648 - 1;
  }
  return buffer;
}

const cooldowns = { star: .055, land: .085, warning: .24, fallbomb: .11, blast: .09, bridge: .12 };
const ducks = { fire: .36, warning: .24, blast: .27, shield: .34, win: .95, timeout: .55 };

export function createAudio({ musicUrl } = {}) {
  let ctx, musicBus, duckBus, sfxBus, paperNoise, customScore;
  let loop, scoreKey, bufferedScore, offset = 0, startedAt = 0;
  let chapter = 0, scene = 'home', mix = { muted: false, music: true, sfx: true };
  const voices = new Set();
  const lastPlayed = new Map();
  const hidden = () => Boolean(globalThis.document?.hidden);

  function stopMusic() {
    if (!loop) return;
    offset = (offset + Math.max(0, ctx.currentTime - startedAt)) % bufferedScore.duration;
    loop.stop();
    loop.disconnect();
    loop = null;
  }

  function syncMusic() {
    if (!ctx) return;
    if (ctx.state !== 'running' || hidden() || mix.muted || !mix.music || (scene !== 'home' && scene !== 'play')) {
      stopMusic();
      return;
    }
    const key = customScore ? 'custom' : scene === 'home' ? 0 : chapter + 1;
    if (loop && key === scoreKey) return;
    stopMusic();
    if (scoreKey !== key) {
      bufferedScore = customScore || renderScore(ctx, scores[key]);
      scoreKey = key;
      offset = 0;
    }
    loop = ctx.createBufferSource();
    loop.buffer = bufferedScore;
    loop.loop = true;
    loop.connect(musicBus);
    startedAt = ctx.currentTime;
    musicBus.gain.cancelScheduledValues(startedAt);
    musicBus.gain.setValueAtTime(0, startedAt);
    musicBus.gain.linearRampToValueAtTime(.50, startedAt + .025);
    loop.start(startedAt, offset);
  }

  function quietEffects() {
    for (const voice of voices) {
      voice.source.stop();
      voice.clean();
    }
  }

  async function loadCustomScore() {
    try {
      const response = await fetch(musicUrl);
      if (!response.ok) return;
      customScore = await ctx.decodeAudioData(await response.arrayBuffer());
      syncMusic();
    } catch {
      // The bundled composition is always available offline.
    }
  }

  async function unlock() {
    if (hidden()) return;
    try {
      if (!ctx) {
        const Audio = globalThis.AudioContext || globalThis.webkitAudioContext;
        if (!Audio) return;
        ctx = new Audio();
        const master = ctx.createGain();
        master.gain.value = .78;
        master.connect(ctx.destination);
        const limiter = ctx.createDynamicsCompressor();
        limiter.threshold.value = -12;
        limiter.knee.value = 10;
        limiter.ratio.value = 7;
        limiter.attack.value = .004;
        limiter.release.value = .13;
        limiter.connect(master);
        musicBus = ctx.createGain();
        duckBus = ctx.createGain();
        musicBus.connect(duckBus);
        duckBus.connect(limiter);
        sfxBus = ctx.createGain();
        sfxBus.gain.value = .70;
        sfxBus.connect(limiter);
        paperNoise = makeNoise(ctx);
        ctx.addEventListener('statechange', syncMusic);
        if (musicUrl) void loadCustomScore();
      }
      if (ctx.state !== 'running') await ctx.resume();
      syncMusic();
    } catch {
      // Browsers may suspend audio or deny the first gesture; the next gesture can retry.
    }
  }

  globalThis.document?.addEventListener('visibilitychange', () => {
    if (!ctx) return;
    if (hidden()) {
      stopMusic();
      quietEffects();
    } else if (ctx.state === 'running') syncMusic();
    else void unlock();
  });

  function setScene(next, index = chapter) {
    scene = next;
    chapter = Number.isInteger(index) && index >= 0 && index < 4 ? index : 0;
    if (scene === 'paused' || scene === 'silent') quietEffects();
    syncMusic();
  }

  function setMix(next) {
    mix = { ...mix, ...next };
    if (mix.muted || !mix.sfx) quietEffects();
    syncMusic();
  }

  function play(type, value) {
    if (!ctx || ctx.state !== 'running' || hidden() || mix.muted || !mix.sfx || scene === 'paused' || scene === 'silent') return;
    const now = ctx.currentTime;
    if (cooldowns[type] && now - (lastPlayed.get(type) ?? -Infinity) < cooldowns[type]) return;
    lastPlayed.set(type, now);
    if (ducks[type] && mix.music) {
      duckBus.gain.cancelScheduledValues(now);
      duckBus.gain.setTargetAtTime(.46, now, .014);
      duckBus.gain.setTargetAtTime(1, now + ducks[type], .085);
    }

    function trigger(source, delay, duration, volume, attack, filter) {
      if (voices.size >= 22) {
        const expendable = Array.from(voices).find(voice => !voice.important);
        if (!expendable && !ducks[type]) return;
        const replace = expendable || voices.values().next().value;
        replace.source.stop();
        replace.clean();
      }
      const envelope = ctx.createGain();
      const at = now + delay;
      const end = at + duration;
      envelope.gain.setValueAtTime(.0001, at);
      envelope.gain.linearRampToValueAtTime(volume, at + attack);
      envelope.gain.exponentialRampToValueAtTime(.0001, end);
      if (filter) { source.connect(filter); filter.connect(envelope); }
      else source.connect(envelope);
      envelope.connect(sfxBus);
      const voice = { source, important: Boolean(ducks[type]), clean() {
        source.onended = null;
        source.disconnect();
        filter?.disconnect();
        envelope.disconnect();
        voices.delete(voice);
      } };
      voices.add(voice);
      source.onended = voice.clean;
      source.start(at);
      source.stop(end + .006);
    }
    function tone(wave, from, to, duration, volume, delay = 0) {
      const oscillator = ctx.createOscillator();
      oscillator.type = wave;
      oscillator.frequency.setValueAtTime(from, now + delay);
      oscillator.frequency.exponentialRampToValueAtTime(to, now + delay + duration);
      trigger(oscillator, delay, duration, volume, .008);
    }
    function noise(filterType, from, to, duration, volume, delay = 0) {
      const source = ctx.createBufferSource();
      source.buffer = paperNoise;
      const filter = ctx.createBiquadFilter();
      filter.type = filterType;
      filter.Q.value = .72;
      filter.frequency.setValueAtTime(from, now + delay);
      filter.frequency.exponentialRampToValueAtTime(to, now + delay + duration);
      trigger(source, delay, duration, volume, .012, filter);
    }
    function phrase(notes, spacing, duration, volume, wave = 'sine') {
      notes.forEach((midi, i) => {
        const freq = hertz(midi);
        tone(wave, freq, freq, duration, volume, i * spacing);
      });
    }

    switch (type) {
      case 'jump': tone('triangle', 285, 590, .14, .27); break;
      case 'double':
        tone('triangle', 455, 760, .12, .24);
        tone('sine', 770, 1040, .15, .18, .058);
        break;
      case 'land': noise('lowpass', 1100, 210, .09, .30); break;
      case 'star': {
        const steps = [0, 2, 4, 7, 9, 12, 14, 16];
        const combo = Math.max(1, Math.floor(Number(value) || 1));
        const freq = hertz(74 + steps[Math.min(combo - 1, steps.length - 1)]);
        tone('sine', freq, freq * 1.008, .21, .21);
        tone('sine', freq * 2, freq * 2, .085, .074);
        break;
      }
      case 'key': phrase([81, 88, 93], .066, .26, .23); break;
      case 'box': tone('triangle', 193, 102, .105, .38); noise('bandpass', 980, 560, .075, .24); break;
      case 'item': phrase([69, 73, 76, 81], .06, .19, .23, 'triangle'); break;
      case 'spring': tone('triangle', 148, 745, .24, .35); tone('sine', 550, 870, .13, .12, .10); break;
      case 'stomp': tone('sine', 160, 62, .12, .44); noise('lowpass', 980, 240, .10, .26); break;
      case 'dash': noise('bandpass', 650, 4300, .155, .43); break;
      case 'fire':
        tone('triangle', 330, 1110, .16, .25);
        noise('highpass', 3400, 1300, .24, .31, .105);
        phrase([81, 86, 90], .049, .20, .13);
        break;
      case 'warning':
        tone('triangle', 810, 690, .13, .35);
        tone('triangle', 810, 690, .13, .32, .19);
        break;
      case 'fallbomb': tone('sine', 910, 145, .34, .28); noise('bandpass', 2100, 390, .28, .21); break;
      case 'blast': tone('sine', 122, 37, .27, .48); noise('lowpass', 2050, 160, .32, .60); break;
      case 'shield':
        noise('highpass', 1850, 6600, .20, .38);
        tone('triangle', 1170, 245, .23, .24);
        break;
      case 'win': phrase([74, 78, 81, 86, 85, 86], .12, .42, .30, 'triangle'); break;
      case 'respawn': phrase([68, 65, 61], .09, .24, .21); break;
      case 'check': phrase([72, 79, 84], .10, .25, .26, 'triangle'); break;
      case 'balloon': tone('sine', 322, 531, .34, .24); noise('bandpass', 870, 1640, .27, .15); break;
      case 'dodge': phrase([79, 83], .07, .16, .16); break;
      case 'bridge': noise('bandpass', 2800, 900, .16, .24); tone('triangle', 595, 605, .17, .13); break;
      case 'break': noise('highpass', 890, 3200, .23, .34); break;
      case 'timeout': phrase([69, 65, 62, 57], .15, .36, .25, 'triangle'); break;
    }
  }
  return { unlock, setScene, setMix, play };
}
