// Donny's Life - all sounds are synthesised with WebAudio (no sound files).
(function (G) {
  'use strict';
  let ctx = null, master = null, sfxBus = null, musicBus = null;
  const A = (G.audio = { musicOn: true });

  A.start = function () {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    ctx = new AC();
    master = ctx.createGain(); master.gain.value = 0.8; master.connect(ctx.destination);
    sfxBus = ctx.createGain(); sfxBus.gain.value = 0.9; sfxBus.connect(master);
    musicBus = ctx.createGain(); musicBus.gain.value = 0.55; musicBus.connect(master);
    startMusic();
  };

  // basic tone with optional pitch slide
  function tone(freq, dur, type, vol, slideTo, delay, bus) {
    if (!ctx) return;
    const t0 = ctx.currentTime + (delay || 0);
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = type || 'sine';
    o.frequency.setValueAtTime(freq, t0);
    if (slideTo) o.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(vol || 0.2, t0 + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g); g.connect(bus || sfxBus);
    o.start(t0); o.stop(t0 + dur + 0.05);
    return o;
  }
  let noiseBuf = null;
  function noise(dur, vol, filterFreq, delay, type) {
    if (!ctx) return;
    if (!noiseBuf) {
      noiseBuf = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
      const d = noiseBuf.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    const t0 = ctx.currentTime + (delay || 0);
    const s = ctx.createBufferSource(); s.buffer = noiseBuf;
    const f = ctx.createBiquadFilter(); f.type = type || 'lowpass'; f.frequency.value = filterFreq || 1200;
    const g = ctx.createGain();
    g.gain.setValueAtTime(vol || 0.2, t0);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    s.connect(f); f.connect(g); g.connect(sfxBus);
    s.start(t0); s.stop(t0 + dur + 0.05);
  }
  function vibrato(o, rate, depth) {
    if (!o) return;
    const l = ctx.createOscillator(), lg = ctx.createGain();
    l.frequency.value = rate; lg.gain.value = depth;
    l.connect(lg); lg.connect(o.frequency);
    l.start(); l.stop(ctx.currentTime + 2);
  }

  // throttle so mashing doesn't make a wall of noise
  const last = {};
  function ok(name, gap) {
    if (!ctx) return false;
    const now = ctx.currentTime;
    if (last[name] && now - last[name] < gap) return false;
    last[name] = now; return true;
  }

  const S = {
    jump() { tone(300, 0.25, 'sine', 0.18, 700); },
    land() { tone(140, 0.12, 'sine', 0.2, 70); },
    step() { noise(0.05, 0.04, 900); },
    boing() { const o = tone(180, 0.45, 'sine', 0.25, 520); vibrato(o, 18, 40); },
    bigBoing() { const o = tone(120, 0.6, 'sine', 0.28, 600); vibrato(o, 14, 60); },
    ding(i) { const f = 880 * Math.pow(2, ((i || 0) % 12) / 12); tone(f, 0.5, 'sine', 0.22); tone(f * 2, 0.35, 'sine', 0.08, null, 0.05); },
    honk() { tone(392, 0.28, 'square', 0.09); tone(494, 0.28, 'square', 0.07); },
    splash() { noise(0.45, 0.22, 1800); noise(0.2, 0.1, 3500, 0.08, 'highpass'); },
    squeak() { tone(1400, 0.15, 'sine', 0.15, 2200); tone(2000, 0.12, 'sine', 0.1, 1300, 0.12); },
    quack() { const o = tone(380, 0.18, 'sawtooth', 0.08, 300); vibrato(o, 30, 20); tone(360, 0.16, 'sawtooth', 0.07, 280, 0.2); },
    moo() { const o = tone(160, 0.9, 'sawtooth', 0.09, 120); vibrato(o, 5, 8); },
    baa() { const o = tone(520, 0.6, 'sawtooth', 0.06, 470); vibrato(o, 12, 30); },
    cluck() { tone(900, 0.06, 'square', 0.06, 600); tone(1000, 0.06, 'square', 0.06, 650, 0.1); tone(800, 0.1, 'square', 0.06, 500, 0.2); },
    oink() { const o = tone(240, 0.25, 'sawtooth', 0.08, 180); vibrato(o, 25, 30); },
    bell() { [523, 1046, 1568, 2093].forEach((f, i) => tone(f, 1.6 - i * 0.3, 'sine', 0.16 / (i + 1))); [392, 784].forEach((f, i) => tone(f, 1.5, 'sine', 0.12 / (i + 1), null, 0.6)); },
    whee() { tone(400, 0.5, 'triangle', 0.15, 1100); tone(1100, 0.6, 'triangle', 0.12, 500, 0.5); },
    pop() { tone(600, 0.1, 'sine', 0.2, 1200); noise(0.06, 0.08, 4000); },
    toot() { tone(440, 0.5, 'triangle', 0.14); tone(554, 0.5, 'triangle', 0.1); tone(659, 0.5, 'triangle', 0.08); },
    chug() { noise(0.08, 0.05, 500); },
    hi() { tone(500, 0.12, 'triangle', 0.12, 700); tone(700, 0.18, 'triangle', 0.12, 600, 0.13); },
    kick() { tone(200, 0.12, 'sine', 0.22, 90); noise(0.05, 0.08, 2000); },
    crumble() { noise(0.4, 0.15, 700); },
    rocket() { noise(0.7, 0.06, 2500, 0, 'highpass'); tone(300, 0.7, 'sine', 0.04, 900); },
    bang() { noise(0.6, 0.3, 1400); tone(90, 0.4, 'sine', 0.25, 40); },
    night() { [784, 659, 523, 392].forEach((f, i) => tone(f, 0.7, 'sine', 0.1, null, i * 0.16)); },
    day() { [392, 523, 659, 784].forEach((f, i) => tone(f, 0.5, 'triangle', 0.1, null, i * 0.12)); },
    cheer() { [523, 659, 784, 1046].forEach((f, i) => tone(f, 0.4, 'triangle', 0.12, null, i * 0.12)); },
    giggle() { [700, 820, 700, 900].forEach((f, i) => tone(f, 0.08, 'sine', 0.1, f * 1.2, i * 0.09)); },
    // silly farm panics
    squawk() { [0, 0.09, 0.18, 0.3].forEach((d, i) => { const o = tone(800 + i * 120, i === 3 ? 0.16 : 0.07, 'square', 0.06, i === 3 ? 1500 : 1100, d); vibrato(o, 40, 60); }); },
    squeal() { const o = tone(700, 0.22, 'sawtooth', 0.07, 1100); vibrato(o, 20, 40); const o2 = tone(1100, 0.3, 'sawtooth', 0.06, 800, 0.24); vibrato(o2, 20, 40); },
    baaBoing() { const o = tone(180, 0.35, 'sine', 0.2, 520); vibrato(o, 18, 40); const b = tone(620, 0.35, 'sawtooth', 0.05, 560, 0.12); vibrato(b, 12, 30); },
    spring() { tone(220, 0.18, 'sine', 0.1, 480); },
    bigMoo() { const o = tone(140, 0.7, 'sawtooth', 0.09, 130); vibrato(o, 5, 8); const o2 = tone(130, 0.5, 'sawtooth', 0.09, 270, 0.65); vibrato(o2, 6, 10); },
    goatMeh() { [0, 0.16, 0.27, 0.38].forEach((d, i) => { const f = 620 - i * 70; const o = tone(f, i ? 0.1 : 0.16, 'sawtooth', 0.06, f - 60, d); vibrato(o, 45, 40); }); },
    neigh() { const o = tone(720, 0.28, 'sawtooth', 0.05, 1150); vibrato(o, 22, 60); const o2 = tone(1100, 0.75, 'sawtooth', 0.05, 420, 0.24); vibrato(o2, 16, 90); noise(0.25, 0.06, 900, 0.95); },
    clop() { tone(1500, 0.035, 'square', 0.035, 800); tone(1150, 0.035, 'square', 0.03, 650, 0.08); },
    snort() { noise(0.3, 0.08, 700); },
    phew() { tone(500, 0.35, 'triangle', 0.06, 250); },
    engine() { tone(70, 0.3, 'sawtooth', 0.05, 90); },
  };
  const gaps = { step: 0.2, splash: 0.35, boing: 0.12, ding: 0.03, honk: 0.25, moo: 1, baa: 0.8, cluck: 0.4, oink: 0.6, quack: 0.4, squeak: 0.25, chug: 0.15, hi: 1.5, kick: 0.1, engine: 0.25, squawk: 0.5, squeal: 0.8, baaBoing: 0.3, spring: 0.15, bigMoo: 1.5, phew: 0.8, goatMeh: 0.6, neigh: 1, clop: 0.15, snort: 1 };
  A.play = function (name, arg) {
    if (!S[name]) return;
    if (!ok(name, gaps[name] !== undefined ? gaps[name] : 0.06)) return;
    S[name](arg);
  };

  // ---------- gentle background music ----------
  // a little pentatonic tune; scheduled ahead with a timer
  const BPM = 96, beat = 60 / BPM;
  const C = 261.63;
  const scale = [0, 2, 4, 7, 9, 12, 14, 16];
  const n = (s) => C * Math.pow(2, scale[s] / 12);
  const melody = [0, 2, 4, 2, 5, 4, 2, -1, 3, 4, 5, 7, 5, 4, 2, -1, 0, 2, 4, 5, 4, 2, 1, -1, 2, 1, 0, 2, 1, 0, 0, -1];
  const bass = [0, 0, 3, 3, 4, 4, 0, 0];
  let step = 0, nextTime = 0, timer = null;
  function startMusic() {
    nextTime = ctx.currentTime + 0.3;
    timer = setInterval(schedule, 100);
  }
  function schedule() {
    if (!ctx) return;
    while (nextTime < ctx.currentTime + 0.4) {
      if (A.musicOn) {
        const m = melody[step % melody.length];
        const t = nextTime - ctx.currentTime;
        if (m >= 0) tone(n(m) * 2, beat * 0.9, 'triangle', 0.045, null, t, musicBus);
        if (step % 4 === 0) {
          const b = bass[Math.floor(step / 4) % bass.length];
          tone(n(b) / 2, beat * 3.5, 'sine', 0.06, null, t, musicBus);
        }
      }
      nextTime += beat / 2; step++;
    }
  }
  A.toggleMusic = function () { A.musicOn = !A.musicOn; return A.musicOn; };
})(window.G);
