// DEEPFALL — input + main loop
(function () {
  const cv = document.getElementById('game');
  initRender(cv);
  window.addEventListener('error', e => G.errors.push(String(e.message || e)));
  const inp = G.input;
  const speed = Math.max(1, Math.min(8, +(new URLSearchParams(location.search).get('speed') || 1)));
  cv.addEventListener('mousemove', e => { inp.mx = e.clientX; inp.my = e.clientY; });
  cv.addEventListener('mousedown', e => { SFX.init(); if (e.button === 0) { inp.lmb = true; inp.lmbPressed = true; } if (e.button === 2) inp.rmb = true; inp.shift = e.shiftKey; });
  window.addEventListener('mouseup', e => { if (e.button === 0) inp.lmb = false; if (e.button === 2) inp.rmb = false; });
  cv.addEventListener('contextmenu', e => e.preventDefault());
  window.addEventListener('keydown', e => {
    if (document.getElementById('title').style.display !== 'none') return;
    inp.shift = e.shiftKey;
    if (['Tab', 'Space', 'Digit1', 'Digit2', 'Digit3', 'Digit4'].includes(e.code)) e.preventDefault();
    if (e.code === 'KeyI' || e.code === 'Tab') { UI.toggleInv(); return; }
    if (e.code === 'Escape') { UI.toggleInv(false); return; }
    if (e.code === 'KeyM') { const m = SFX.toggleMute(); msg(m ? 'Sound off' : 'Sound on'); return; }
    if (e.code === 'Space') { pickNearest(); return; }
    inp.keys[e.code] = true;
  });
  window.addEventListener('keyup', e => { inp.keys[e.code] = false; inp.shift = e.shiftKey; });
  window.addEventListener('blur', () => { inp.keys = {}; inp.lmb = inp.rmb = false; });
  function pickNearest() {
    const p = G.player; let best = null, bd = 160;
    for (const o of G.ground) { if (o.kind !== 'item' || !o.landed) continue; const d = Math.hypot(o.x - p.x, o.y - p.y); if (d < bd) { bd = d; best = o; } }
    if (best) { if (bd < 50) pickup(best); else { p.targetItem = best; p.path = G.dun.path(p.x, p.y, best.x, best.y); } }
  }
  function updateHover() {
    const w = screenToWorld(inp.mx, inp.my); inp.wx = w.x; inp.wy = w.y;
    let hit = null; for (const r of G.labelRects) if (w.x >= r.x && w.x <= r.x + r.w && w.y >= r.y && w.y <= r.y + r.h) { hit = r.o; break; }
    if (!hit) for (const o of G.ground) if (o.kind === 'item' && o.landed && Math.hypot(o.x - w.x, o.y - 6 - w.y) < 14) { hit = o; break; }
    G.hoverItem = hit;
    if (hit && !G.invOpen && !G.dialog) { UI.showTip(UI.tooltipHTML(hit.item, { ground: true }), inp.mx, inp.my); UI.tipFor = 'ground'; }
    else if (UI.tipFor === 'ground') UI.hideTip();
  }
  let last = performance.now(), started = false, fpsAcc = 0, fpsN = 0;
  G.fps = 60;
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    fpsAcc += dt; fpsN++; if (fpsAcc > 1) { G.fps = fpsN / fpsAcc; fpsAcc = 0; fpsN = 0; }
    if (started) {
      try {
        updateHover();
        if (G.botTick) G.botTick(dt);
        for (let i = 0; i < speed; i++) update(dt);
        render();
        if (G.invOpen && ((now / 250) | 0) !== G._invR) { G._invR = (now / 250) | 0; }
      } catch (e) { G.errors.push(String(e && e.stack || e)); console.error(e); }
    }
    requestAnimationFrame(frame);
  }
  function start(save) {
    G.hero = save || newHero(); G.log.startTime = performance.now();
    startFloor(); started = true;
    if (!save) showBanner('DEEPFALL', 'Floor 1 — kill, loot, descend', '#ff9a4a', 3.5);
  }
  UI.bindInv(); UI.bindPact(); UI.bindTitle(start); UI.showTitle();
  window.G = G; window.DEEPFALL = { start, simulateDrops, equipFromBag, compareItem, pickup, descend, gamble, generateItem };
  requestAnimationFrame(frame);
})();
