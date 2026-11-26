// DEEPFALL — WebAudio synthesized SFX (no asset files)
const SFX = (() => {
  let ctx = null, master = null, comp = null, noiseBuf = null, ambient = null;
  let muted = false; const last = {};
  function init() {
    if (ctx) { if (ctx.state !== 'running') { try { ctx.resume(); } catch (e) { } } return; }
    try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return; }
    comp = ctx.createDynamicsCompressor(); comp.threshold.value = -16; comp.ratio.value = 6;
    master = ctx.createGain(); master.gain.value = 0.55; master.connect(comp); comp.connect(ctx.destination);
    noiseBuf = ctx.createBuffer(1, ctx.sampleRate * 1.5, ctx.sampleRate);
    const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    startAmbient();
    // iOS Safari: a started silent buffer inside a user gesture fully unlocks audio output
    try { const sb = ctx.createBuffer(1, 1, 22050), ss = ctx.createBufferSource(); ss.buffer = sb; ss.connect(ctx.destination); ss.start(0); } catch (e) { }
    if (ctx.state !== 'running') { try { ctx.resume(); } catch (e) { } }
  }
  function startAmbient() {
    const src = ctx.createBufferSource(); src.buffer = noiseBuf; src.loop = true;
    const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 180;
    const g = ctx.createGain(); g.gain.value = 0.07;
    const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.value = 41;
    const og = ctx.createGain(); og.gain.value = 0.05;
    const lfo = ctx.createOscillator(); lfo.frequency.value = 0.07; const lg = ctx.createGain(); lg.gain.value = 0.03;
    lfo.connect(lg); lg.connect(og.gain);
    src.connect(f); f.connect(g); g.connect(master); o.connect(og); og.connect(master);
    src.start(); o.start(); lfo.start(); ambient = g;
  }
  function t() { return ctx.currentTime; }
  function env(g, a, peak, dec, start) { const s = start ?? t(); g.gain.setValueAtTime(0.0001, s); g.gain.exponentialRampToValueAtTime(peak, s + a); g.gain.exponentialRampToValueAtTime(0.0001, s + a + dec); }
  function tone(freq, type, peak, dec, opts = {}) {
    const s = t() + (opts.delay || 0); const o = ctx.createOscillator(); o.type = type; o.frequency.setValueAtTime(freq, s);
    if (opts.slide) o.frequency.exponentialRampToValueAtTime(Math.max(20, opts.slide), s + dec);
    const g = ctx.createGain(); env(g, opts.attack || 0.004, peak, dec, s);
    let node = o; if (opts.filter) { const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = opts.filter; o.connect(f); node = f; }
    node.connect(g); g.connect(opts.dest || master); o.start(s); o.stop(s + dec + 0.1);
  }
  function noise(peak, dec, freq, type = 'bandpass', opts = {}) {
    const s = t() + (opts.delay || 0); const src = ctx.createBufferSource(); src.buffer = noiseBuf;
    src.playbackRate.value = opts.rate || 1;
    const f = ctx.createBiquadFilter(); f.type = type; f.frequency.setValueAtTime(freq, s); f.Q.value = opts.q || 1;
    if (opts.sweep) f.frequency.exponentialRampToValueAtTime(opts.sweep, s + dec);
    const g = ctx.createGain(); env(g, opts.attack || 0.003, peak, dec, s);
    src.connect(f); f.connect(g); g.connect(master); src.start(s, Math.random()); src.stop(s + dec + 0.1);
  }
  function rate(name, ms) { const n = performance.now(); if (last[name] && n - last[name] < ms) return false; last[name] = n; return true; }
  const P = {
    swing() { if (!rate('swing', 40)) return; noise(0.35, 0.12, 900, 'bandpass', { sweep: 2600, q: 0.8 }); },
    hit(heavy) { if (!rate('hit', 30)) return; tone(heavy ? 90 : 130, 'sine', 0.55, 0.12, { slide: 45 }); noise(0.35, 0.07, 1800, 'highpass'); },
    crit() { if (!rate('crit', 50)) return; tone(160, 'square', 0.25, 0.1, { slide: 50, filter: 1200 }); noise(0.5, 0.1, 3000, 'bandpass', { q: 2 }); tone(1400, 'triangle', 0.12, 0.08); },
    kill() { if (!rate('kill', 35)) return; noise(0.45, 0.22, 500, 'lowpass', { sweep: 120 }); tone(70, 'sine', 0.4, 0.18, { slide: 35 }); },
    gold() { if (!rate('gold', 45)) return; const b = 1800 + Math.random() * 300; tone(b, 'triangle', 0.18, 0.12); tone(b * 1.5, 'triangle', 0.12, 0.16, { delay: 0.05 }); },
    drop() { if (!rate('drop', 40)) return; tone(220, 'sine', 0.25, 0.08, { slide: 110 }); noise(0.15, 0.05, 2500); },
    magicDrop() { if (!rate('mdrop', 60)) return; tone(660, 'sine', 0.15, 0.25); tone(990, 'sine', 0.1, 0.3, { delay: 0.06 }); },
    rareDrop() { if (!rate('rdrop', 80)) return; [523, 784, 1046].forEach((f, i) => tone(f, 'triangle', 0.18, 0.45, { delay: i * 0.07 })); },
    legendary() {
      [196, 247, 294, 392, 494, 587].forEach((f, i) => { tone(f, 'sawtooth', 0.09, 1.8, { delay: i * 0.05, attack: 0.08, filter: 1800 }); tone(f * 2, 'sine', 0.08, 1.6, { delay: 0.25 + i * 0.07, attack: 0.05 }); });
      tone(55, 'sine', 0.5, 1.2, { slide: 40 }); noise(0.2, 1.6, 6000, 'highpass', { attack: 0.3 });
    },
    pickup() { if (!rate('pick', 40)) return; tone(400, 'triangle', 0.2, 0.06); tone(700, 'triangle', 0.15, 0.08, { delay: 0.04 }); },
    equip() { noise(0.3, 0.12, 1200, 'bandpass', { q: 3 }); tone(300, 'square', 0.08, 0.1, { filter: 1500 }); },
    firebolt() { if (!rate('fb', 40)) return; noise(0.3, 0.25, 700, 'bandpass', { sweep: 300 }); tone(300, 'sawtooth', 0.08, 0.2, { slide: 120, filter: 900 }); },
    explode(big) { if (!rate('exp', 40)) return; noise(big ? 0.9 : 0.55, big ? 0.7 : 0.35, 900, 'lowpass', { sweep: 80 }); tone(big ? 55 : 80, 'sine', big ? 0.8 : 0.5, big ? 0.6 : 0.3, { slide: 30 }); },
    leap() { noise(0.3, 0.2, 400, 'bandpass', { sweep: 1500 }); },
    slam() { noise(0.8, 0.5, 600, 'lowpass', { sweep: 60 }); tone(48, 'sine', 0.9, 0.5, { slide: 28 }); },
    whirl() { if (!rate('whirl', 140)) return; noise(0.22, 0.14, 700, 'bandpass', { sweep: 1600, q: 1.5 }); },
    warcry() { tone(110, 'sawtooth', 0.3, 0.7, { slide: 70, filter: 900, attack: 0.03 }); tone(165, 'sawtooth', 0.2, 0.7, { slide: 100, filter: 900, attack: 0.03 }); noise(0.3, 0.6, 500, 'bandpass'); },
    meteorFall() { noise(0.35, 0.55, 300, 'bandpass', { sweep: 2000 }); },
    levelup() { [262, 330, 392, 523, 659, 784].forEach((f, i) => tone(f, 'triangle', 0.2, 0.5, { delay: i * 0.06 })); tone(131, 'sine', 0.3, 1.0); },
    potion() { [500, 650, 820].forEach((f, i) => tone(f, 'sine', 0.15, 0.2, { delay: i * 0.05, slide: f * 1.3 })); },
    hurt() { if (!rate('hurt', 120)) return; tone(220, 'square', 0.15, 0.12, { slide: 110, filter: 800 }); noise(0.25, 0.1, 400, 'lowpass'); },
    enemyCast() { if (!rate('ecast', 120)) return; tone(440, 'sine', 0.08, 0.35, { slide: 880, attack: 0.2 }); },
    arrow() { if (!rate('arrow', 80)) return; noise(0.15, 0.08, 3000, 'highpass'); },
    telegraph() { if (!rate('tele', 150)) return; tone(90, 'sawtooth', 0.12, 0.4, { filter: 400, attack: 0.1 }); },
    stairs() { [392, 330, 262, 196].forEach((f, i) => tone(f, 'triangle', 0.18, 0.5, { delay: i * 0.1 })); noise(0.3, 1.2, 300, 'lowpass', { attack: 0.3 }); },
    imp() { if (!rate('imp', 600)) return; [1200, 1500, 1300].forEach((f, i) => tone(f, 'square', 0.05, 0.08, { delay: i * 0.07, filter: 3000 })); },
    bossRoar() { tone(70, 'sawtooth', 0.5, 1.4, { slide: 40, filter: 500, attack: 0.1 }); noise(0.5, 1.3, 300, 'lowpass', { attack: 0.1 }); },
    death() { tone(196, 'sawtooth', 0.25, 1.5, { slide: 49, filter: 700 }); noise(0.4, 1.5, 200, 'lowpass'); },
    zap() { if (!rate('zap', 60)) return; noise(0.3, 0.12, 4000, 'highpass'); tone(1800, 'square', 0.06, 0.08, { slide: 600, filter: 4000 }); },
    click() { tone(800, 'sine', 0.08, 0.04); },
    sell() { tone(1500, 'triangle', 0.15, 0.1); tone(2200, 'triangle', 0.1, 0.12, { delay: 0.05 }); },
  };
  const api = { init, get ctx() { return ctx; }, toggleMute() { muted = !muted; if (master) master.gain.value = muted ? 0 : 0.55; return muted; } };
  for (const k in P) api[k] = (...a) => { if (!ctx || muted) return; try { P[k](...a); } catch (e) { } };
  return api;
})();
