// DEEPFALL — touch controls: floating joystick, action buttons with cooldown sweeps, tap-to-pick-up, auto-aim.
// Writes into the same G.input fields the mouse/keyboard use, so the sim has a single input path.
const Touch = (() => {
  const $ = id => document.getElementById(id);
  const joy = { id: null, ox: 0, oy: 0, x: 0, y: 0, active: false };
  const held = {};            // action -> touch identifier
  const pending = {};         // one-frame pulses (leap / warcry / meteor / potion)
  // Button layout, relative to the Attack button centre (before scaling by k). Compact 3-row fan in both layouts; every box keeps a >=4px gap
  // to its neighbours (checked by test/layout_test.py). Entries: [dx, dy, size].
  const LAY = {
    portrait:  { attack: [0, 0, 80], firebrand: [-72, 4, 52], potion: [-129, 4, 50], leap: [-50, -72, 52], whirl: [8, -72, 52], warcry: [-50, -130, 50], meteor: [8, -130, 50] },
    landscape: { attack: [0, 0, 76], firebrand: [-66, 0, 48], potion: [-117, 0, 46], leap: [-30, -66, 48], whirl: [-84, -66, 48], warcry: [-84, -118, 46], meteor: [-138, -118, 46] },
  };
  const BTN = {
    attack:    { icon: 'cleave',    hold: true },
    firebrand: { icon: 'firebrand', hold: true },
    leap:      { icon: 'leap' },
    whirl:     { icon: 'whirl',     hold: true },
    warcry:    { icon: 'warcry' },
    meteor:    { icon: 'meteor' },
    potion:    { icon: 'potion' },
  };
  const els = {}; let built = false, lastHidden = null, lastLoot = null;

  function build() {
    if (built) return; built = true;
    const cl = $('btn-cluster');
    for (const [id, b] of Object.entries(BTN)) {
      const e = document.createElement('div'); e.className = 'tb' + (id === 'attack' ? ' big' : ''); e.dataset.act = id;
      e.innerHTML = `<img alt=""><div class="cd"></div><span class="lbl"></span><span class="key"></span>`;
      e.querySelector('img').src = skillIcon(b.icon).toDataURL();
      cl.appendChild(e); els[id] = e;
    }
    $('tb-inv').addEventListener('touchstart', ev => { ev.preventDefault(); ev.stopPropagation(); SFX.init(); UI.toggleInv(true); }, { passive: false });
    $('tb-inv').addEventListener('click', () => { SFX.init(); UI.toggleInv(true); });
    $('tb-loot').addEventListener('click', () => { G.autoLoot = !G.autoLoot; SFX.init(); $('tb-loot').classList.toggle('on', G.autoLoot); $('tb-loot').title = G.autoLoot ? 'Auto-loot on' : 'Tap to loot'; });
    $('tb-mute').addEventListener('click', () => { const m = SFX.toggleMute(); $('tb-mute').textContent = m ? 'Muted' : 'Sound'; });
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
      if (joy.id == null && t.clientX < R.W * 0.6 && (!R.portrait || t.clientY > R.H * 0.25)) {
        joy.id = t.identifier; joy.ox = t.clientX; joy.oy = t.clientY; joy.x = joy.y = 0; joy.active = true; showJoy(t.clientX, t.clientY, 0, 0); $('joy-hint').style.opacity = 0;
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
      if (t.identifier === joy.id) { joy.id = null; joy.active = false; joy.x = joy.y = 0; $('joy').style.display = 'none'; $('joy-hint').style.opacity = ''; }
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
    if (lastLoot !== G.autoLoot) { lastLoot = G.autoLoot; $('tb-loot').classList.toggle('on', G.autoLoot); }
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
  // Position every control from the VISIBLE viewport (R.W x R.H = visualViewport, i.e. below Safari's bars) + safe-area insets.
  const rects = {};
  function layout() {
    if (!built || typeof R === 'undefined' || !R.W) return;
    const W = R.W, H = R.H, sf = R.safe, port = R.portrait, L = LAY[port ? 'portrait' : 'landscape'];
    const k = port ? Math.max(0.8, Math.min(1.15, W / 390)) : Math.max(0.75, Math.min(1.1, H / 320));
    const m = port ? 14 : 10, as = L.attack[2] * k;
    const ax = W - sf.r - m - as / 2, ay = H - sf.b - m - as / 2 - (port ? 6 : 0);
    let top = 1e9;
    for (const id in L) {
      const [dx, dy, sz] = L[id], s = sz * k, cx = ax + dx * k, cy = ay + dy * k, e = els[id];
      e.style.width = e.style.height = s + 'px'; e.style.left = (cx - s / 2) + 'px'; e.style.top = (cy - s / 2) + 'px';
      e.querySelector('.lbl').style.fontSize = Math.round(15 * Math.min(1, s / 52)) + 'px';
      top = Math.min(top, cy - s / 2);
    }
    R.ctrlTop = top - 4;
    // top-right menu row (Bag / Auto / Sound)
    const tb = $('top-btns'); tb.style.top = (sf.t + 4) + 'px'; tb.style.right = (sf.r + 8) + 'px';
    // idle joystick hint: faint ring bottom-left, where the left thumb rests
    const jh = $('joy-hint'), js = 92 * k; jh.style.width = jh.style.height = js + 'px'; jh.style.left = (sf.l + 14) + 'px'; jh.style.top = (Math.min(ay, H - sf.b - js / 2 - 4) - js / 2) + 'px';
    $('joy').style.setProperty('--k', k);
  }
  function enable(on) {
    G.touch = on; document.body.classList.toggle('touch', on); 
    if (on) { build(); $('tb-loot').classList.toggle('on', G.autoLoot); }
    if (typeof R !== 'undefined' && R.cv) setQuality(R.quality); // resize() calls layout()
  }
  return { enable, before, after, layout, joy, held, BTN, els };
})();
