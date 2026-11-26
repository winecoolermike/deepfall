// DEEPFALL — touch controls: floating joystick, action buttons with cooldown sweeps, tap-to-pick-up, auto-aim.
// Writes into the same G.input fields the mouse/keyboard use, so the sim has a single input path.
const Touch = (() => {
  const $ = id => document.getElementById(id);
  const joy = { id: null, ox: 0, oy: 0, x: 0, y: 0, active: false };
  const held = {};            // action -> touch identifier
  const pending = {};         // one-frame pulses (leap / warcry / meteor / potion)
  const BTN = {               // dx,dy from the Attack button centre (px), skill id
    attack:    { dx: 0,    dy: 0,    size: 92, icon: 'cleave',    hold: true },
    firebrand: { dx: -100, dy: 6,    size: 58, icon: 'firebrand', hold: true },
    leap:      { dx: -78,  dy: -66,  size: 58, icon: 'leap' },
    whirl:     { dx: -16,  dy: -102, size: 58, icon: 'whirl',     hold: true },
    warcry:    { dx: -170, dy: -52,  size: 54, icon: 'warcry' },
    meteor:    { dx: -96,  dy: -150, size: 54, icon: 'meteor' },
    potion:    { dx: -174, dy: 40,   size: 50, icon: 'potion' },
  };
  const els = {}; let built = false, lastHidden = null, lastLoot = null;

  function build() {
    if (built) return; built = true;
    const cl = $('btn-cluster');
    for (const [id, b] of Object.entries(BTN)) {
      const e = document.createElement('div'); e.className = 'tb' + (id === 'attack' ? ' big' : ''); e.dataset.act = id;
      e.style.cssText = `width:${b.size}px;height:${b.size}px;left:${b.dx - b.size / 2}px;top:${b.dy - b.size / 2}px`;
      e.innerHTML = `<img alt=""><div class="cd"></div><span class="lbl"></span><span class="key"></span>`;
      e.querySelector('img').src = skillIcon(b.icon).toDataURL();
      cl.appendChild(e); els[id] = e;
    }
    $('tb-inv').addEventListener('touchstart', ev => { ev.preventDefault(); ev.stopPropagation(); SFX.init(); UI.toggleInv(true); }, { passive: false });
    $('tb-inv').addEventListener('click', () => { SFX.init(); UI.toggleInv(true); });
    $('tb-loot').addEventListener('click', () => { G.autoLoot = !G.autoLoot; SFX.init(); $('tb-loot').classList.toggle('on', G.autoLoot); $('tb-loot').textContent = 'Loot: ' + (G.autoLoot ? 'AUTO' : 'TAP'); });
    $('tb-mute').addEventListener('click', () => { const m = SFX.toggleMute(); $('tb-mute').textContent = m ? 'Sound: OFF' : 'Sound: ON'; });
    const cv = $('game');
    cv.addEventListener('touchstart', onCanvasStart, { passive: false });
    $('btn-cluster').addEventListener('touchstart', onBtnStart, { passive: false });
    document.addEventListener('touchmove', onMove, { passive: false });
    document.addEventListener('touchend', onEnd, { passive: false });
    document.addEventListener('touchcancel', onEnd, { passive: false });
    window.addEventListener('blur', releaseAll);
  }

  function onBtnStart(ev) {
    const e = ev.target.closest('[data-act]'); if (!e) return;
    ev.preventDefault(); SFX.init();
    const act = e.dataset.act; const t = ev.changedTouches[0];
    e.classList.add('down');
    if (BTN[act].hold) held[act] = t.identifier; else pending[act] = true;
  }
  function onCanvasStart(ev) {
    ev.preventDefault(); SFX.init();
    if (G.dialog || G.invOpen || !G.player) return;
    for (const t of ev.changedTouches) {
      // tap on loot (label or item) -> walk over and pick up
      const w = screenToWorld(t.clientX, t.clientY); const pad = 12 / R.Z; let hit = null;
      for (const r of G.labelRects) if (w.x >= r.x - pad && w.x <= r.x + r.w + pad && w.y >= r.y - pad && w.y <= r.y + r.h + pad) { hit = r.o; break; }
      if (!hit) for (const o of G.ground) if (o.kind === 'item' && o.landed && Math.hypot(o.x - w.x, o.y - 6 - w.y) < 30 / R.Z) { hit = o; break; }
      if (hit) { const p = G.player; if (Math.hypot(hit.x - p.x, hit.y - p.y) < 50) pickup(hit); else { p.targetItem = hit; p.target = null; p.path = G.dun.path(p.x, p.y, hit.x, hit.y); } continue; }
      if (joy.id == null && t.clientX < R.W * 0.58) {
        joy.id = t.identifier; joy.ox = t.clientX; joy.oy = t.clientY; joy.x = joy.y = 0; joy.active = true; showJoy(t.clientX, t.clientY, 0, 0);
      }
    }
  }
  function onMove(ev) {
    for (const t of ev.changedTouches) {
      if (t.identifier !== joy.id) continue; ev.preventDefault();
      let dx = t.clientX - joy.ox, dy = t.clientY - joy.oy; const R0 = 52, d = Math.hypot(dx, dy);
      if (d > R0) { joy.ox += dx / d * (d - R0); joy.oy += dy / d * (d - R0); dx = dx / d * R0; dy = dy / d * R0; } // floating: base follows the thumb
      joy.x = dx / R0; joy.y = dy / R0; showJoy(joy.ox, joy.oy, dx, dy);
    }
  }
  function onEnd(ev) {
    for (const t of ev.changedTouches) {
      if (t.identifier === joy.id) { joy.id = null; joy.active = false; joy.x = joy.y = 0; $('joy').style.display = 'none'; }
      for (const a in held) if (held[a] === t.identifier) { delete held[a]; els[a].classList.remove('down'); }
    }
    for (const a in els) if (!(a in held) && !pending[a]) els[a].classList.remove('down');
    // iOS only unlocks audio inside touchend/click handlers
    SFX.init();
  }
  function releaseAll() { joy.id = null; joy.active = false; joy.x = joy.y = 0; $('joy').style.display = 'none'; for (const a in held) { delete held[a]; els[a].classList.remove('down'); } }
  function showJoy(x, y, dx, dy) {
    const j = $('joy'); j.style.display = 'block'; j.style.left = x + 'px'; j.style.top = y + 'px';
    $('joy-knob').style.transform = `translate(${dx}px,${dy}px)`;
  }

  // nearest valid enemy within range, biased toward the aim direction
  function pickTarget(p, dirx, diry, range) {
    let best = null, bs = 1e9;
    for (const m of G.monsters) {
      if (m.dead) continue; const dx = m.x - p.x, dy = m.y - p.y, d = Math.hypot(dx, dy); if (d > range) continue;
      if (!m.awake && !G.dun.los(p.x, p.y, m.x, m.y)) continue;
      const cos = d > 1 ? (dx * dirx + dy * diry) / d : 1; const sc = d * (1.5 - 0.5 * cos) * (m.imp ? 0.7 : 1);
      if (sc < bs) { bs = sc; best = m; }
    }
    return best;
  }

  function before(dt) {
    const inp = G.input, p = G.player; if (!p) return;
    const ui = G.invOpen || G.dialog || document.getElementById('title').style.display !== 'none' || G.paused;
    if (ui !== lastHidden) { lastHidden = ui; document.body.classList.toggle('ui-open', !!ui); if (ui) releaseAll(); }
    if (lastLoot !== G.autoLoot) { lastLoot = G.autoLoot; $('tb-loot').classList.toggle('on', G.autoLoot); $('tb-loot').textContent = 'Loot: ' + (G.autoLoot ? 'AUTO' : 'TAP'); }
    const mag = Math.hypot(joy.x, joy.y);
    inp.joy = joy.active && mag > 0.14 && !G.dead ? { x: joy.x, y: joy.y } : null;
    const dirx = inp.joy ? joy.x / mag : Math.cos(p.face), diry = inp.joy ? joy.y / mag : Math.sin(p.face);
    const tgt = pickTarget(p, dirx, diry, 380);
    G.touchTarget = tgt;
    let ax, ay;
    if (tgt) { ax = tgt.x; ay = tgt.y; } else { ax = p.x + dirx * 260; ay = p.y + diry * 260; }
    inp.wx = ax; inp.wy = ay;
    inp.lmbPressed = false;
    inp.lmb = !!held.attack && !held.firebrand; // holding Firebrand takes priority over the auto-attack
    // with no joystick: chase+attack a nearby target, otherwise swing in place toward facing
    inp.shift = !!(held.attack && !inp.joy && !(tgt && Math.hypot(tgt.x - p.x, tgt.y - p.y) < 300));
    inp.rmb = !!held.firebrand;
    inp.keys.Digit2 = !!held.whirl;
    if (pending.leap) inp.keys.Digit1 = true;
    if (pending.warcry) inp.keys.Digit3 = true;
    if (pending.meteor) inp.keys.Digit4 = true;
    if (pending.potion) inp.keys.KeyQ = true;
    // meteor: drop it on the densest nearby cluster rather than a single enemy
    if (pending.meteor && tgt) { let bx = tgt.x, by = tgt.y, bn = 0; for (const m of G.monsters) { if (m.dead || Math.hypot(m.x - p.x, m.y - p.y) > 380) continue; let n = 0; for (const o of G.monsters) if (!o.dead && Math.hypot(o.x - m.x, o.y - m.y) < 110) n++; if (n > bn) { bn = n; bx = m.x; by = m.y; } } inp.wx = bx; inp.wy = by; }
  }
  function after() {
    const inp = G.input;
    for (const a in pending) { delete pending[a]; }
    inp.keys.Digit1 = inp.keys.Digit3 = inp.keys.Digit4 = inp.keys.KeyQ = false;
    for (const a in els) if (!(a in held)) els[a].classList.remove('down');
    updateButtons();
  }
  let skFrame = 0;
  function updateButtons() {
    if ((skFrame++ & 1) || !G.player) return; const p = G.player, h = G.hero, s = G.stats;
    for (const id in BTN) {
      const e = els[id]; const sk = SKILLS[id]; let cd = 0, mx = 0, locked = false, noRes = false;
      if (id === 'potion') { cd = p.cds.potion; mx = 12; }
      else if (sk) { locked = h.level < sk.unlock; if (sk.cd) { cd = p.cds[id] || 0; mx = sk.cd * (1 - s.cdr); } if (sk.cost && p.ember < sk.cost) noRes = true; }
      const f = mx && cd > 0 ? Math.min(1, cd / mx) : 0;
      e.style.setProperty('--cd', (f * 360).toFixed(0) + 'deg');
      e.classList.toggle('locked', locked); e.classList.toggle('nores', noRes && !locked);
      const lbl = e.querySelector('.lbl'); lbl.textContent = locked ? 'Lv' + sk.unlock : cd > 0 ? (cd >= 1 ? Math.ceil(cd) : cd.toFixed(1)) : '';
    }
  }
  function layout() { // scale the cluster + stick to the screen height (phones in landscape can be only ~320-390px tall)
    const k = Math.max(0.7, Math.min(1.05, R.H / 400)); $('btn-cluster').style.transform = `scale(${k})`; $('joy').style.setProperty('--k', k);
  }
  function enable(on) {
    G.touch = on; document.body.classList.toggle('touch', on); window.addEventListener('resize', layout);
    if (on) { build(); $('tb-loot').classList.toggle('on', G.autoLoot); $('tb-loot').textContent = 'Loot: ' + (G.autoLoot ? 'AUTO' : 'TAP'); }
    if (typeof R !== 'undefined' && R.cv) { setQuality(R.quality); layout(); }
  }
  return { enable, before, after, joy, held, BTN, els };
})();
