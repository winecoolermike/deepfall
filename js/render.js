// DEEPFALL — rendering: 3/4 top-down dungeon, procedural sprites, dynamic lighting, HUD
const R = { cv: null, g: null, W: 0, H: 0, cx: 0, cy: 0, portrait: false, ctrlTop: 0, minimapRect: null, hudRect: null, S: 1, Z: 1, lsc: 0.5, safe: { l: 0, t: 0, r: 0, b: 0 }, light: null, lg: null, imgCache: {}, skillIcons: {}, quality: 0 };
function initRender(cv) {
  R.cv = cv; R.g = cv.getContext('2d'); R.light = document.createElement('canvas'); R.lg = R.light.getContext('2d');
  resize(); window.addEventListener('resize', resize);
}
function viewSize() { // the VISIBLE area (below Safari's address/tab bars): visualViewport first, innerWidth/Height as fallback
  const vv = window.visualViewport; let W = window.innerWidth, H = window.innerHeight;
  if (vv && vv.width > 0 && vv.height > 0) { W = Math.min(W || 1e9, Math.round(vv.width)); H = Math.min(H || 1e9, Math.round(vv.height)); }
  return { W: Math.max(1, W), H: Math.max(1, H) };
}
function readSafe() {
  let pr = document.getElementById('safe-probe');
  if (!pr) { pr = document.createElement('div'); pr.id = 'safe-probe'; pr.style.cssText = 'position:fixed;left:0;top:0;width:0;height:0;visibility:hidden;pointer-events:none;padding:var(--sat,0px) var(--sar,0px) var(--sab,0px) var(--sal,0px)'; document.body.appendChild(pr); }
  const cs = getComputedStyle(pr);
  R.safe = { t: parseFloat(cs.paddingTop) || 0, r: parseFloat(cs.paddingRight) || 0, b: parseFloat(cs.paddingBottom) || 0, l: parseFloat(cs.paddingLeft) || 0 };
}
function resize() {
  const vs = viewSize(), W = vs.W, H = vs.H, dpr = window.devicePixelRatio || 1;
  const rs = document.documentElement.style; rs.setProperty('--vw', W + 'px'); rs.setProperty('--vh', H + 'px');
  readSafe();
  // device-pixel-ratio cap: desktop stays 1x; touch devices up to 2x within a pixel budget, reduced further by the adaptive quality level
  let S = G.touch ? Math.min(dpr, 2) : 1;
  const budget = G.touch ? 1.5e6 : 1e9; if (W * H * S * S > budget) S = Math.max(1, Math.sqrt(budget / (W * H)));
  S = Math.max(1, S - 0.25 * R.quality);
  R.S = S; R.W = W; R.H = H; R.portrait = G.touch && H >= W;
  document.body.classList.toggle('portrait', R.portrait); document.body.classList.toggle('landscape', !!G.touch && !R.portrait);
  R.cv.width = Math.round(W * S); R.cv.height = Math.round(H * S); R.cv.style.width = W + 'px'; R.cv.style.height = H + 'px';
  R.ctrlTop = H; if (G.touch && typeof Touch !== 'undefined') Touch.layout();   // computes control rects + R.ctrlTop
  // camera zoom + focus point: portrait shows ~540 world px across and keeps the hero in the upper playfield, above the thumbs
  R.cx = W / 2; R.cy = H / 2;
  if (G.touch) {
    if (R.portrait) { R.Z = Math.max(0.55, Math.min(1, W / 540)); const top = R.safe.t + 56; R.cy = top + Math.max(60, R.ctrlTop - top) * 0.55; }
    else { R.Z = Math.max(0.55, Math.min(1, H / 480)); R.cy = H * 0.52; }
  } else R.Z = 1;
  R.lsc = G.touch ? [0.34, 0.26, 0.2][R.quality] : 0.5;
  R.light.width = Math.ceil(W * R.lsc); R.light.height = Math.ceil(H * R.lsc);
}
function setQuality(q) { R.quality = Math.max(0, Math.min(2, q)); G.fxScale = G.touch ? [0.6, 0.4, 0.25][R.quality] : 1; resize(); }
function imgFor(it) { const u = itemIcon(it); let im = R.imgCache[u]; if (!im) { im = new Image(); im.src = u; R.imgCache[u] = im; } return im; }
function screenToWorld(sx, sy) { return { x: (sx - R.cx) / R.Z + G.cam.x, y: (sy - R.cy) / R.Z + G.cam.y }; }

function render() {
  const g = R.g, W = R.W, H = R.H, S = R.S, Z = R.Z; const p = G.player, d = G.dun;
  if (!d || !p) return;
  // camera: smooth follow with slight cursor lead
  const lead = G.touch ? 0 : 0.12, tx = p.x + (G.input.wx - p.x) * lead, ty = p.y + (G.input.wy - p.y) * lead;
  G.cam.x += (tx - G.cam.x) * 0.15; G.cam.y += (ty - G.cam.y) * 0.15;
  const shakeY = G.shake > 0 ? Math.sin(G.time * 90) * G.shakeAmp * (G.shake / 0.1) : 0; // vertical-only (Cheng)
  const ox = Math.round(R.cx - G.cam.x * Z), oy = Math.round(R.cy - G.cam.y * Z + shakeY);
  g.setTransform(S, 0, 0, S, 0, 0); g.fillStyle = '#000'; g.fillRect(0, 0, W, H);
  g.setTransform(S * Z, 0, 0, S * Z, S * ox, S * oy);
  const vx0 = G.cam.x - R.cx / Z - 60, vy0 = G.cam.y - R.cy / Z - 60, vx1 = G.cam.x + (W - R.cx) / Z + 60, vy1 = G.cam.y + (H - R.cy) / Z + 100;
  // floor
  const sx = Math.max(0, vx0), sy = Math.max(0, vy0), sw = Math.min(d.floorCanvas.width, vx1) - sx, sh = Math.min(d.floorCanvas.height, vy1) - sy;
  if (sw > 0 && sh > 0) g.drawImage(d.floorCanvas, sx, sy, sw, sh, sx, sy, sw, sh);
  const c0 = Math.max(0, Math.floor(vx0 / T)), c1 = Math.min(d.W - 1, Math.ceil(vx1 / T)), r0 = Math.max(0, Math.floor(vy0 / T)), r1 = Math.min(d.H - 1, Math.ceil(vy1 / T));
  // stairs
  if (!d.stairs.hidden) drawStairs(g, d.stairs.x, d.stairs.y);
  for (const b of d.braziers) drawBrazier(g, b.x, b.y);
  // ground layer: corpses, hazards, items
  for (const f of G.fx) if (f.type === 'corpse') drawCorpse(g, f);
  for (const h of G.hazards) drawHazard(g, h);
  for (const o of G.ground) drawGroundObj(g, o);
  // sorted entities interleaved with wall rows (correct occlusion in 3/4 view)
  const ents = [];
  for (const m of G.monsters) if (!m.dead && m.x > vx0 && m.x < vx1 && m.y > vy0 && m.y < vy1) ents.push({ y: m.y, m });
  if (!G.dead) ents.push({ y: p.y, player: true });
  for (const q of G.projs) if (q.owner === 'm' && q.type === 'arrow') ents.push({ y: q.y, q });
  ents.sort((a, b) => a.y - b.y);
  let ei = 0;
  for (let r = r0; r <= r1 + 1; r++) {
    const rowBottom = (r + 1) * T;
    while (ei < ents.length && ents[ei].y < r * T) { drawEnt(g, ents[ei]); ei++; }
    if (r <= r1) for (let c = c0; c <= c1; c++) { const w = d.wall[d.idx(c, r)]; if (!w) continue; if (!d.explored[d.idx(c, r)] && !nearExplored(d, c, r)) continue; drawWall(g, d, c, r, w); }
  }
  while (ei < ents.length) drawEnt(g, ents[ei++]);
  // unexplored mask
  g.fillStyle = '#000';
  for (let r = r0; r <= r1; r++) for (let c = c0; c <= c1; c++) { const i = d.idx(c, r); if (d.grid[i] && !d.explored[i]) g.fillRect(c * T, r * T - WALL_H, T, T + WALL_H); }
  // non-glow particles
  for (const q of G.parts) if (!q.glow) { const a = 1 - q.life / q.max; g.globalAlpha = q.kind === 'smoke' ? a * 0.5 : Math.min(1, a * 1.5); g.fillStyle = q.color; const s = q.kind === 'smoke' ? q.size * (1 + q.life * 2) : q.size; g.fillRect(q.x - s / 2, q.y - q.z - s / 2, s, s); }
  g.globalAlpha = 1;
  // ---------- lighting ----------
  drawLighting(g, ox, oy);
  // ---------- glow layer (additive, after darkness so fire actually glows) ----------
  g.setTransform(S * Z, 0, 0, S * Z, S * ox, S * oy); g.globalCompositeOperation = 'lighter';
  drawGlow(g);
  g.globalCompositeOperation = 'source-over';
  // world-space UI
  drawLabels(g);
  drawWorldBars(g);
  for (const t of G.texts) { const a = 1 - Math.max(0, (t.t - t.dur * 0.6) / (t.dur * 0.4)); g.globalAlpha = a; const sc = t.crit ? 1 + Math.max(0, 0.4 - t.t * 2) : 1; g.font = `bold ${Math.round(t.size * sc)}px Georgia, serif`; g.textAlign = 'center'; g.lineWidth = 3; g.strokeStyle = 'rgba(0,0,0,0.85)'; g.strokeText(t.text, t.x, t.y); g.fillStyle = t.color; g.fillText(t.text, t.x, t.y); }
  g.globalAlpha = 1;
  // ---------- screen HUD ----------
  g.setTransform(S, 0, 0, S, 0, 0);
  drawHUD(g);
}
function nearExplored(d, c, r) { for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const X = c + i, Y = r + j; if (X >= 0 && Y >= 0 && X < d.W && Y < d.H && d.explored[d.idx(X, Y)] && d.grid[d.idx(X, Y)]) return true; } return false; }
function drawWall(g, d, c, r, w) {
  const x = c * T, y = r * T;
  g.drawImage(d.wallTops[(w - 1) & 3], x, y - WALL_H);
  if (!d.solid(c, r + 1)) g.drawImage(d.wallFronts[(w - 1 + c) & 3], x, y + T - WALL_H);
  // rim highlight where top meets floor
  g.fillStyle = 'rgba(255,255,255,0.06)'; if (!d.solid(c, r - 1)) g.fillRect(x, y - WALL_H, T, 2);
}
function drawStairs(g, x, y) {
  g.save(); g.translate(x, y);
  g.fillStyle = '#050405'; g.beginPath(); g.ellipse(0, 0, 30, 22, 0, 0, 7); g.fill();
  for (let i = 0; i < 5; i++) { g.fillStyle = `rgba(${70 - i * 12},${60 - i * 10},${55 - i * 10},1)`; g.fillRect(-22 + i * 2, -14 + i * 6, 44 - i * 4, 5); }
  const pulse = 0.5 + 0.5 * Math.sin(G.time * 3);
  g.strokeStyle = `rgba(160,120,255,${0.35 + pulse * 0.4})`; g.lineWidth = 2; g.beginPath(); g.ellipse(0, 0, 34, 25, 0, 0, 7); g.stroke();
  g.restore();
}
function drawBrazier(g, x, y) { g.fillStyle = '#2a2220'; g.beginPath(); g.ellipse(x, y + 6, 14, 7, 0, 0, 7); g.fill(); g.fillStyle = '#4a3a30'; g.fillRect(x - 10, y - 10, 20, 16); }
function drawCorpse(g, f) {
  const a = 1 - f.t / f.dur; g.globalAlpha = Math.min(1, a * 2) * 0.8; g.save(); g.translate(f.x, f.y); g.rotate(f.ang);
  g.fillStyle = shade(f.color, -40); g.beginPath(); g.ellipse(0, 0, f.r * 1.1, f.r * 0.55, 0, 0, 7); g.fill();
  g.restore(); g.globalAlpha = 1;
}
function shade(hex, amt) { const n = parseInt(hex.slice(1), 16); const r = Math.max(0, Math.min(255, (n >> 16) + amt)), gg = Math.max(0, Math.min(255, ((n >> 8) & 255) + amt)), b = Math.max(0, Math.min(255, (n & 255) + amt)); return `rgb(${r},${gg},${b})`; }

function drawHazard(g, h) {
  const k = Math.min(1, h.t / h.dur);
  if (h.owner === 'tele') {
    if (h.type === 'circle') { g.fillStyle = h.soft ? 'rgba(255,140,40,0.12)' : 'rgba(255,40,30,0.16)'; g.beginPath(); g.arc(h.x, h.y, h.r, 0, 7); g.fill(); g.fillStyle = h.soft ? 'rgba(255,140,40,0.25)' : 'rgba(255,50,30,0.35)'; g.beginPath(); g.arc(h.x, h.y, h.r * k, 0, 7); g.fill(); g.strokeStyle = 'rgba(255,90,60,0.9)'; g.lineWidth = 2; g.beginPath(); g.arc(h.x, h.y, h.r, 0, 7); g.stroke(); }
    if (h.type === 'line') { g.save(); g.translate(h.x, h.y); g.rotate(h.ang); g.fillStyle = 'rgba(255,40,30,0.15)'; g.fillRect(0, -h.w / 2, h.len, h.w); g.fillStyle = 'rgba(255,50,30,0.35)'; g.fillRect(0, -h.w / 2, h.len * k, h.w); g.strokeStyle = 'rgba(255,90,60,0.9)'; g.lineWidth = 2; g.strokeRect(0, -h.w / 2, h.len, h.w); g.restore(); }
    return;
  }
  if (h.type === 'fire') { const a = Math.min(1, (h.dur - h.t) / 0.5); g.globalAlpha = a; const gr = g.createRadialGradient(h.x, h.y, 0, h.x, h.y, h.r); gr.addColorStop(0, 'rgba(60,15,0,0.55)'); gr.addColorStop(1, 'rgba(20,5,0,0)'); g.fillStyle = gr; g.beginPath(); g.arc(h.x, h.y, h.r, 0, 7); g.fill(); g.globalAlpha = 1; }
  if (h.type === 'poison') { const on = h.t > (h.delay || 0); const a = Math.min(1, (h.dur - h.t) / 0.5); g.globalAlpha = a; g.fillStyle = on ? 'rgba(80,160,40,0.35)' : 'rgba(80,160,40,0.12)'; g.beginPath(); g.arc(h.x, h.y, h.r * (on ? 1 : h.t / h.delay), 0, 7); g.fill(); g.strokeStyle = 'rgba(140,255,80,0.6)'; g.lineWidth = 2; g.beginPath(); g.arc(h.x, h.y, h.r, 0, 7); g.stroke(); g.globalAlpha = 1; }
  if (h.type === 'frost') { g.fillStyle = 'rgba(120,200,255,0.12)'; g.beginPath(); g.arc(h.x, h.y, h.r, 0, 7); g.fill(); g.fillStyle = 'rgba(150,220,255,0.3)'; g.beginPath(); g.arc(h.x, h.y, h.r * k, 0, 7); g.fill(); g.strokeStyle = 'rgba(180,230,255,0.9)'; g.lineWidth = 2; g.beginPath(); g.arc(h.x, h.y, h.r, 0, 7); g.stroke(); }
  if (h.type === 'bomb') { const pulse = Math.sin(h.t * 20) * 0.5 + 0.5; g.fillStyle = `rgba(255,80,20,${0.12 + pulse * 0.15})`; g.beginPath(); g.arc(h.x, h.y, h.r, 0, 7); g.fill(); g.strokeStyle = 'rgba(255,120,40,0.9)'; g.lineWidth = 2; g.beginPath(); g.arc(h.x, h.y, h.r * k, 0, 7); g.stroke(); }
  if (h.type === 'meteor') { g.strokeStyle = 'rgba(255,160,60,0.7)'; g.lineWidth = 2; g.beginPath(); g.arc(h.x, h.y, h.r, 0, 7); g.stroke(); g.fillStyle = 'rgba(0,0,0,0.35)'; g.beginPath(); g.arc(h.x, h.y, h.r * k, 0, 7); g.fill(); }
  if (h.type === 'vortex') { const p = G.player; g.strokeStyle = 'rgba(180,120,255,0.8)'; g.lineWidth = 2; for (let i = 0; i < 3; i++) { g.beginPath(); g.arc(p.x, p.y, 30 + i * 12 - k * 20, G.time * 8 + i, G.time * 8 + i + 3); g.stroke(); } if (!h.src.dead) { g.setLineDash([6, 6]); g.beginPath(); g.moveTo(p.x, p.y); g.lineTo(h.src.x, h.src.y); g.stroke(); g.setLineDash([]); } }
}
function drawGroundObj(g, o) {
  let x = o.x, y = o.y, z = 0;
  if (!o.landed) { const t = o.t / o.fly; x = o.sx + (o.x - o.sx) * t; y = o.sy + (o.y - o.sy) * t; z = Math.sin(t * Math.PI) * 60; }
  g.fillStyle = 'rgba(0,0,0,0.4)'; g.beginPath(); g.ellipse(x, y + 3, 9, 4, 0, 0, 7); g.fill();
  if (o.kind === 'gold') { g.fillStyle = '#c99a2a'; g.beginPath(); g.ellipse(x, y - z, 7, 4, 0, 0, 7); g.fill(); g.fillStyle = '#ffe07a'; g.beginPath(); g.ellipse(x - 2, y - z - 2, 4, 2.5, 0, 0, 7); g.fill(); return; }
  if (o.kind === 'globe') { const b = Math.sin(o.ph * 4) * 2; g.fillStyle = '#b01020'; g.beginPath(); g.arc(x, y - z - 8 - b, 8, 0, 7); g.fill(); g.fillStyle = 'rgba(255,200,200,0.7)'; g.beginPath(); g.arc(x - 3, y - z - 11 - b, 2.5, 0, 7); g.fill(); return; }
  const it = o.item; const im = imgFor(it);
  g.save(); g.translate(x, y - z - 6); g.rotate(o.landed ? -0.5 : o.t * 12);
  if (im.complete) g.drawImage(im, -13, -13, 26, 26); g.restore();
}
function drawEnt(g, e) {
  if (e.player) return drawPlayer(g, G.player);
  if (e.q) { const q = e.q; g.save(); g.translate(q.x, q.y - 14); g.rotate(q.ang); g.strokeStyle = '#d8c8a0'; g.lineWidth = 2; g.beginPath(); g.moveTo(-14, 0); g.lineTo(6, 0); g.stroke(); g.fillStyle = '#eee'; g.beginPath(); g.moveTo(9, 0); g.lineTo(3, -3); g.lineTo(3, 3); g.fill(); g.restore(); return; }
  drawMonster(g, e.m);
}
function drawPlayer(g, p) {
  const z = p.z || 0, x = p.x, y = p.y;
  const fl = p.flash > 0, W = c => fl ? '#ffffff' : c;
  g.fillStyle = 'rgba(0,0,0,0.45)'; g.beginPath(); g.ellipse(x, y + 2, 16 * (1 - z / 200), 7 * (1 - z / 200), 0, 0, 7); g.fill();
  g.save(); g.translate(x, y - z);
  if (p.invuln > 0 && !p.leap && Math.floor(G.time * 12) % 2) g.globalAlpha = 0.5;
  const f = p.face, cf = Math.cos(f), sf = Math.sin(f);
  const bob = Math.sin(p.walkPh * 1.6) * 1.5;
  // legs
  const lg = Math.sin(p.walkPh * 1.6) * 5;
  g.fillStyle = W('#2c2a2e'); g.fillRect(-7 + lg * 0.3, -6, 5, 8); g.fillRect(2 - lg * 0.3, -6, 5, 8);
  // cape (behind)
  g.fillStyle = W('#7a1a14'); g.beginPath(); g.moveTo(-10, -26 + bob); g.lineTo(10, -26 + bob); g.lineTo(13 - cf * 6, -2 - sf * 4); g.lineTo(-13 - cf * 6, -2 - sf * 4); g.closePath(); g.fill();
  // torso
  g.fillStyle = W('#6f747e'); g.beginPath(); g.ellipse(0, -18 + bob, 12, 11, 0, 0, 7); g.fill();
  g.fillStyle = W('#9aa0aa'); g.beginPath(); g.ellipse(-3, -21 + bob, 6, 4, 0, 0, 7); g.fill();
  g.fillStyle = W(p.warcryT > 0 ? '#ff9a2a' : '#a8341c'); g.fillRect(-3, -24 + bob, 6, 14);
  // pauldrons
  g.fillStyle = W('#565a63'); g.beginPath(); g.arc(-11, -23 + bob, 6, 0, 7); g.arc(11, -23 + bob, 6, 0, 7); g.fill();
  // head / helm
  const hx = cf * 2.5, hy = -33 + bob + sf * 1.5;
  g.fillStyle = W('#4e525b'); g.beginPath(); g.arc(hx, hy, 8, 0, 7); g.fill();
  g.fillStyle = W('#2a2c31'); g.fillRect(hx - 8, hy - 2, 16, 3);
  g.fillStyle = '#ffb040'; g.fillRect(hx - 5 + cf * 3, hy - 1.5, 10, 2); // visor glow
  g.fillStyle = W('#8a2a1a'); g.beginPath(); g.moveTo(hx, hy - 8); g.lineTo(hx + 2, hy - 15); g.lineTo(hx - 2, hy - 15); g.fill();
  // weapon: no wind-up — pops straight into the swing silhouette (Cheng: cut ~180 ms anticipation)
  let wa;
  if (p.whirl) wa = p.face;
  else if (p.swingT > 0) { const t = 1 - p.swingT / 0.2; wa = f + p.swingDir * (-1.3 + 2.6 * Math.min(1, t * 1.6)); }
  else wa = f + 0.9;
  drawWeapon(g, wa, bob, fl);
  g.restore(); g.globalAlpha = 1;
  if (G.touch && !G.dead) { // portrait phones: the HP bar lives over the hero's head, where the eyes already are
    const bx = x - 22, by = y - z - 62, f = Math.max(0, p.hp / p.maxHp);
    g.fillStyle = 'rgba(0,0,0,0.7)'; g.fillRect(bx - 1, by - 1, 46, 7); g.fillStyle = f < 0.3 ? '#ff3a2a' : '#c42a2a'; g.fillRect(bx, by, 44 * f, 5);
  }
}
function drawWeapon(g, ang, bob, fl) {
  const w = G.hero.equip.weapon; const art = w ? w.art : 'sword'; const leg = w && w.rarity === 'legendary';
  g.save(); g.translate(0, -18 + bob); g.rotate(ang);
  const blade = fl ? '#fff' : leg ? '#ffd8a0' : '#d8dce4';
  g.fillStyle = '#4a3220'; g.fillRect(8, -2, 10, 4);
  if (art === 'sword') { g.fillStyle = '#8a6a3a'; g.fillRect(16, -6, 3, 12); g.fillStyle = blade; g.beginPath(); g.moveTo(19, -3); g.lineTo(46, -2); g.lineTo(50, 0); g.lineTo(46, 2); g.lineTo(19, 3); g.fill(); }
  else if (art === 'axe') { g.fillStyle = '#4a3220'; g.fillRect(16, -2, 26, 4); g.fillStyle = blade; g.beginPath(); g.moveTo(34, -2); g.lineTo(42, -12); g.lineTo(46, 0); g.lineTo(42, 12); g.lineTo(34, 2); g.fill(); }
  else { g.fillStyle = '#4a3220'; g.fillRect(16, -2, 24, 4); g.fillStyle = blade; g.beginPath(); g.arc(42, 0, 8, 0, 7); g.fill(); g.fillStyle = '#777'; g.fillRect(36, -9, 4, 18); }
  if (leg) { g.globalCompositeOperation = 'lighter'; g.fillStyle = 'rgba(255,140,40,0.35)'; g.beginPath(); g.ellipse(34, 0, 18, 6, 0, 0, 7); g.fill(); g.globalCompositeOperation = 'source-over'; }
  g.restore();
}
function drawMonster(g, m) {
  const x = m.x, y = m.y, fl = m.flash > 0, W = c => fl ? '#ffffff' : c, s = m.size;
  const hov = G.hoverMon === m;
  // elite aura
  if (m.elite && m.elite !== 'minion' || m.boss) {
    const col = m.boss ? 'rgba(255,60,30,' : m.elite === 'rare' ? 'rgba(255,210,60,' : 'rgba(90,140,255,';
    g.strokeStyle = col + (0.5 + 0.3 * Math.sin(G.time * 5 + m.ph)) + ')'; g.lineWidth = 2; g.beginPath(); g.ellipse(x, y + 2, m.r * 1.3, m.r * 0.6, 0, 0, 7); g.stroke();
  }
  g.fillStyle = 'rgba(0,0,0,0.45)'; g.beginPath(); g.ellipse(x, y + 2, m.r * 1.05, m.r * 0.45, 0, 0, 7); g.fill();
  if (hov) { g.strokeStyle = 'rgba(255,60,40,0.9)'; g.lineWidth = 2; g.beginPath(); g.ellipse(x, y + 2, m.r * 1.2, m.r * 0.55, 0, 0, 7); g.stroke(); }
  g.save(); g.translate(x, y);
  const f = m.face, cf = Math.cos(f), sf = Math.sin(f), wob = Math.sin((m.walk || 0) * 2) * 1.5;
  const wind = m.state === 'windup' ? 1 - Math.max(0, m.t) / (m.M.windup || 1) : 0;
  const tint = m.elite === 'champion' ? '#5a7adf' : null;
  if (m.type === 'ghoul') {
    const lunge = m.lunge > 0 ? (m.lunge -= 0.016, 8) : 0; g.translate(cf * (lunge - wind * 4), sf * (lunge - wind * 4));
    g.fillStyle = W(tint || '#56604a'); g.beginPath(); g.ellipse(0, -12 * s + wob, 11 * s, 10 * s, 0, 0, 7); g.fill();
    g.fillStyle = W('#3c4434'); g.beginPath(); g.ellipse(-cf * 3, -16 * s + wob, 8 * s, 5 * s, 0, 0, 7); g.fill();
    g.fillStyle = W('#7f8f6a'); g.beginPath(); g.arc(cf * 8 * s, -16 * s + sf * 4 + wob, 6 * s, 0, 7); g.fill();
    g.fillStyle = '#ff3020'; g.fillRect(cf * 10 * s - 3, -18 * s + sf * 4 + wob, 2, 2); g.fillRect(cf * 10 * s + 1, -18 * s + sf * 4 + wob, 2, 2);
    g.strokeStyle = W('#9aa080'); g.lineWidth = 2.5; g.beginPath(); g.moveTo(-8 * s, -12 * s); g.lineTo(-8 * s + cf * 14, -6 * s + sf * 10 - wind * 6); g.moveTo(8 * s, -12 * s); g.lineTo(8 * s + cf * 14, -6 * s + sf * 10 - wind * 6); g.stroke();
  } else if (m.type === 'archer') {
    g.strokeStyle = W(tint || '#d9d2bd'); g.lineWidth = 2.5; g.beginPath(); g.moveTo(-4, 0); g.lineTo(-2, -12); g.moveTo(4, 0); g.lineTo(2, -12); g.stroke();
    g.fillStyle = W(tint || '#cfc7b0'); g.fillRect(-6, -26 + wob, 12, 14);
    g.strokeStyle = 'rgba(40,30,20,0.8)'; g.lineWidth = 1; for (let i = 0; i < 3; i++) { g.beginPath(); g.moveTo(-5, -23 + i * 4 + wob); g.lineTo(5, -23 + i * 4 + wob); g.stroke(); }
    g.fillStyle = W('#ece4cc'); g.beginPath(); g.arc(0, -32 + wob, 6.5, 0, 7); g.fill(); g.fillStyle = '#111'; g.fillRect(-4 + cf * 2, -34 + wob, 3, 3); g.fillRect(1 + cf * 2, -34 + wob, 3, 3);
    g.save(); g.translate(cf * 10, -20 + sf * 6); g.rotate(f); g.strokeStyle = W('#7a5a30'); g.lineWidth = 2.5; g.beginPath(); g.arc(0, 0, 12, -1.2, 1.2); g.stroke();
    g.strokeStyle = '#ccc'; g.lineWidth = 1; g.beginPath(); g.moveTo(Math.cos(-1.2) * 12, Math.sin(-1.2) * 12); g.lineTo(-wind * 10, 0); g.lineTo(Math.cos(1.2) * 12, Math.sin(1.2) * 12); g.stroke(); g.restore();
  } else if (m.type === 'cultist') {
    g.fillStyle = W(tint || '#3e2352'); g.beginPath(); g.moveTo(-12 * s, 0); g.lineTo(12 * s, 0); g.lineTo(6 * s, -26 * s + wob); g.lineTo(-6 * s, -26 * s + wob); g.closePath(); g.fill();
    g.fillStyle = W('#2a1838'); g.beginPath(); g.arc(0, -30 * s + wob, 8 * s, 0, 7); g.fill();
    g.fillStyle = '#d070ff'; g.fillRect(-4 + cf * 3, -31 * s + wob, 2.5, 2); g.fillRect(1.5 + cf * 3, -31 * s + wob, 2.5, 2);
    if (wind > 0) { g.globalCompositeOperation = 'lighter'; g.fillStyle = `rgba(200,90,255,${0.4 + wind * 0.5})`; g.beginPath(); g.arc(cf * 14, -18 + sf * 8, 3 + wind * 8, 0, 7); g.fill(); g.globalCompositeOperation = 'source-over'; }
  } else if (m.type === 'brute') {
    const up = wind * 12;
    g.fillStyle = W(tint || '#6a3a2e'); g.beginPath(); g.ellipse(0, -22 * s + wob, 20 * s, 18 * s, 0, 0, 7); g.fill();
    g.fillStyle = W('#4a281e'); g.beginPath(); g.ellipse(0, -14 * s + wob, 16 * s, 8 * s, 0, 0, 7); g.fill();
    g.fillStyle = W('#8a5444'); g.beginPath(); g.arc(cf * 6, -38 * s + wob, 7 * s, 0, 7); g.fill();
    g.fillStyle = '#ffcc30'; g.fillRect(cf * 8 - 4, -40 * s + wob, 3, 2); g.fillRect(cf * 8 + 1, -40 * s + wob, 3, 2);
    g.fillStyle = W('#5a3026'); g.beginPath(); g.arc(-20 * s + cf * 8, -18 * s - up + sf * 6, 9 * s, 0, 7); g.arc(20 * s + cf * 8, -18 * s - up + sf * 6, 9 * s, 0, 7); g.fill();
  } else if (m.type === 'imp') {
    const hop = Math.abs(Math.sin(m.ph * 10)) * 6;
    g.fillStyle = W('#7a5a1a'); g.beginPath(); g.ellipse(-cf * 6, -16 - hop, 11, 12, 0, 0, 7); g.fill(); // loot sack
    g.fillStyle = '#ffd860'; for (let i = 0; i < 3; i++) g.fillRect(-cf * 6 - 6 + i * 4, -26 - hop, 3, 3);
    g.fillStyle = W('#5a8a3a'); g.beginPath(); g.ellipse(0, -10 - hop, 7, 8, 0, 0, 7); g.fill();
    g.beginPath(); g.arc(cf * 4, -20 - hop, 6, 0, 7); g.fill(); g.fillStyle = '#ffee80'; g.fillRect(cf * 6 - 2, -22 - hop, 2, 2); g.fillRect(cf * 6 + 1, -22 - hop, 2, 2);
  } else if (m.type === 'boss') {
    const en = m.enraged; const act = m.state === 'act';
    g.fillStyle = W('#2a1412'); g.beginPath(); g.ellipse(0, -10, 34, 16, 0, 0, 7); g.fill();
    g.fillStyle = W(en ? '#7a2018' : '#4a1c18'); g.beginPath(); g.ellipse(0, -44 + wob, 36, 34, 0, 0, 7); g.fill();
    g.strokeStyle = fl ? '#fff' : `rgba(255,${en ? 60 : 120},30,${0.6 + 0.4 * Math.sin(G.time * 6)})`; g.lineWidth = 2.5;
    g.beginPath(); g.moveTo(-18, -60); g.lineTo(-6, -44); g.lineTo(-14, -30); g.moveTo(16, -62); g.lineTo(6, -46); g.lineTo(14, -28); g.moveTo(0, -70); g.lineTo(2, -52); g.stroke();
    g.fillStyle = W('#3a1614'); g.beginPath(); g.arc(-38 + cf * 6, -48 - (act ? 14 : 0), 15, 0, 7); g.arc(38 + cf * 6, -48 - (act ? 14 : 0), 15, 0, 7); g.fill();
    g.fillStyle = W('#5a2420'); g.beginPath(); g.arc(cf * 8, -82 + wob, 15, 0, 7); g.fill();
    g.fillStyle = '#ffd040'; for (let i = -2; i <= 2; i++) { g.beginPath(); g.moveTo(cf * 8 + i * 6 - 3, -94 + wob); g.lineTo(cf * 8 + i * 6, -106 - Math.abs(i) * -2 + wob + Math.sin(G.time * 8 + i) * 2); g.lineTo(cf * 8 + i * 6 + 3, -94 + wob); g.fill(); }
    g.fillStyle = en ? '#ff2a10' : '#ff9a20'; g.fillRect(cf * 10 - 8, -85 + wob, 5, 3); g.fillRect(cf * 10 + 3, -85 + wob, 5, 3);
  }
  if (m.affixes.includes('Fortified')) { g.strokeStyle = `rgba(200,220,255,${0.3 + 0.2 * Math.sin(G.time * 4)})`; g.lineWidth = 2; g.beginPath(); g.arc(0, -m.r, m.r * 1.3, 0, 7); g.stroke(); }
  g.restore();
}
function drawLighting(g, ox, oy) {
  const lc = R.light, lg = R.lg, d = G.dun, p = G.player; const sc = R.lsc, Z = R.Z, S = R.S;
  const B = d.biome.ambient;
  lg.setTransform(1, 0, 0, 1, 0, 0); lg.globalCompositeOperation = 'source-over';
  lg.fillStyle = `rgba(${B[0]},${B[1]},${B[2]},0.93)`; lg.fillRect(0, 0, lc.width, lc.height);
  lg.globalCompositeOperation = 'destination-out';
  const lights = collectLights();
  for (const L of lights) {
    const x = (L.x * Z + ox) * sc, y = (L.y * Z + oy) * sc, r = L.r * Z * sc; if (x < -r || y < -r || x > lc.width + r || y > lc.height + r) continue;
    const gr = lg.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, `rgba(0,0,0,${L.i})`); gr.addColorStop(0.5, `rgba(0,0,0,${L.i * 0.6})`); gr.addColorStop(1, 'rgba(0,0,0,0)');
    lg.fillStyle = gr; lg.fillRect(x - r, y - r, r * 2, r * 2);
  }
  g.setTransform(S, 0, 0, S, 0, 0); g.imageSmoothingEnabled = true; g.drawImage(lc, 0, 0, R.W, R.H);
  // colored light tint
  g.globalCompositeOperation = 'lighter';
  for (const L of lights) { if (!L.c) continue; const x = L.x * Z + ox, y = L.y * Z + oy, r = L.r * 0.8 * Z; if (x < -r || y < -r || x > R.W + r || y > R.H + r) continue; const gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, L.c); gr.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2); }
  g.globalCompositeOperation = 'source-over';
  // low-health vignette (feedback where the eyes are)
  const hpF = p.hp / p.maxHp;
  const vg = g.createRadialGradient(R.W / 2, R.H / 2, Math.min(R.W, R.H) * 0.35, R.W / 2, R.H / 2, Math.max(R.W, R.H) * 0.75);
  vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, hpF < 0.3 ? `rgba(120,0,0,${0.45 + 0.2 * Math.sin(G.time * 6)})` : 'rgba(0,0,0,0.55)'); g.fillStyle = vg; g.fillRect(0, 0, R.W, R.H);
}
function hexA(hex, a) { const n = parseInt(hex.slice(1), 16); return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`; }
function collectLights() {
  const p = G.player, d = G.dun, L = [];
  L.push({ x: p.x, y: p.y - 20, r: 440, i: 1, c: 'rgba(255,190,120,0.10)' });
  for (const t of d.torches) { const fl = 0.85 + 0.15 * Math.sin(G.time * 9 + t.ph) * Math.sin(G.time * 13.7 + t.ph * 2); L.push({ x: t.x, y: t.y + 10, r: 250 * fl, i: 0.9, c: hexA(d.biome.torch, 0.16 * fl) }); }
  for (const b of d.braziers) L.push({ x: b.x, y: b.y, r: 300, i: 1, c: 'rgba(255,90,40,0.2)' });
  if (!d.stairs.hidden) L.push({ x: d.stairs.x, y: d.stairs.y, r: 160, i: 0.8, c: 'rgba(150,110,255,0.25)' });
  for (const q of G.projs) if (q.type !== 'arrow') L.push({ x: q.x, y: q.y, r: q.type === 'fire' ? 170 : 120, i: 0.8, c: q.owner === 'm' ? 'rgba(180,80,255,0.2)' : 'rgba(255,140,50,0.22)' });
  for (const h of G.hazards) { if (h.type === 'fire') L.push({ x: h.x, y: h.y, r: h.r * 2.2, i: 0.6, c: 'rgba(255,100,30,0.12)' }); if (h.type === 'meteor') L.push({ x: h.x, y: h.y, r: h.r * 2 * (h.t / h.dur), i: 0.7, c: 'rgba(255,140,50,0.15)' }); }
  for (const f of G.fx) if (f.type === 'light') { const a = 1 - f.t / f.dur; L.push({ x: f.x, y: f.y, r: f.r * (0.6 + 0.4 * a), i: a, c: hexA(f.color, 0.3 * a) }); }
  for (const o of G.ground) if (o.landed && o.kind === 'item' && (o.item.rarity === 'legendary' || o.item.rarity === 'rare')) L.push({ x: o.x, y: o.y - 30, r: o.item.rarity === 'legendary' ? 200 : 110, i: 0.8, c: o.item.rarity === 'legendary' ? 'rgba(255,140,30,0.25)' : 'rgba(255,220,80,0.15)' });
  if (G.bossRef && !G.bossRef.dead) L.push({ x: G.bossRef.x, y: G.bossRef.y - 50, r: 260, i: 0.7, c: 'rgba(255,80,30,0.18)' });
  for (const m of G.monsters) if (!m.dead && m.affixes.includes('Molten')) L.push({ x: m.x, y: m.y, r: 120, i: 0.5, c: 'rgba(255,90,20,0.15)' });
  return L;
}
function drawGlow(g) {
  const d = G.dun;
  // torches flames
  for (const t of d.torches) { const fl = Math.sin(G.time * 11 + t.ph) * 2; g.fillStyle = hexA(d.biome.torch, 0.9); g.beginPath(); g.ellipse(t.x, t.y - 4 + fl * 0.3, 3.5, 7 + fl, 0, 0, 7); g.fill(); g.fillStyle = 'rgba(255,240,200,0.9)'; g.beginPath(); g.ellipse(t.x, t.y - 2, 1.8, 3.5, 0, 0, 7); g.fill(); if (Math.random() < 0.05) burst(t.x, t.y - 8, 1, d.biome.torch, 20, { glow: true, vz: 30, life: 0.8, size: 2 }); }
  for (const b of d.braziers) { for (let i = 0; i < 3; i++) { g.fillStyle = 'rgba(255,120,40,0.5)'; g.beginPath(); g.ellipse(b.x + Math.sin(G.time * 7 + i) * 3, b.y - 16 - i * 5, 9 - i * 2, 12 - i * 2, 0, 0, 7); g.fill(); } if (Math.random() < 0.3) burst(b.x, b.y - 20, 1, '#ff8a3a', 30, { glow: true, vz: 70, life: 0.9, size: 2.5 }); }
  // loot beams (height + shape encode rarity, not only color)
  for (const o of G.ground) {
    if (!o.landed || o.kind !== 'item') continue; const r = o.item.rarity;
    if (r === 'legendary' || r === 'rare') {
      const hgt = r === 'legendary' ? 320 : 100, wdt = r === 'legendary' ? 22 : 7, col = r === 'legendary' ? [255, 140, 30] : [255, 220, 80];
      const pulse = 0.75 + 0.25 * Math.sin(o.ph * 4);
      const gr = g.createLinearGradient(0, o.y - hgt, 0, o.y); gr.addColorStop(0, `rgba(${col},0)`); gr.addColorStop(1, `rgba(${col},${0.55 * pulse})`);
      g.fillStyle = gr; g.fillRect(o.x - wdt / 2, o.y - hgt, wdt, hgt); g.fillStyle = `rgba(255,250,230,${0.5 * pulse})`; g.fillRect(o.x - 1.5, o.y - hgt * 0.8, 3, hgt * 0.8);
      g.fillStyle = `rgba(${col},${0.25 * pulse})`; g.beginPath(); g.ellipse(o.x, o.y, wdt * 2.2, wdt, 0, 0, 7); g.fill();
      if (r === 'legendary' && Math.random() < 0.3) burst(o.x + (Math.random() - 0.5) * 16, o.y, 1, '#ffb040', 10, { glow: true, vz: 80, life: 1.2, size: 2.5, drag: 0.5 });
    } else if (r === 'magic') { g.fillStyle = `rgba(100,140,255,${0.3 + 0.2 * Math.sin(o.ph * 5)})`; g.beginPath(); g.ellipse(o.x, o.y, 10, 5, 0, 0, 7); g.fill(); }
  }
  // fire hazards
  for (const h of G.hazards) {
    if (h.type === 'fire') { const a = Math.min(1, (h.dur - h.t) / 0.5) * (h.owner === 'p' ? 0.5 : 0.6); for (let i = 0; i < 3; i++) { const ox = Math.sin(G.time * 3 + i * 2 + h.x) * h.r * 0.3, oy = Math.cos(G.time * 2.5 + i * 2) * h.r * 0.2; g.fillStyle = `rgba(255,${90 + i * 30},30,${a * 0.35})`; g.beginPath(); g.ellipse(h.x + ox, h.y + oy, h.r * 0.6, h.r * 0.35, 0, 0, 7); g.fill(); } }
    if (h.type === 'meteor') { const k = h.t / h.dur; const my = h.y - (1 - k) * 520, mx = h.x + (1 - k) * 160; g.fillStyle = 'rgba(255,170,60,0.9)'; g.beginPath(); g.arc(mx, my, h.r * 0.22, 0, 7); g.fill(); g.strokeStyle = 'rgba(255,120,30,0.5)'; g.lineWidth = h.r * 0.25; g.beginPath(); g.moveTo(mx, my); g.lineTo(mx + 60, my - 190); g.stroke(); }
  }
  // projectiles
  for (const q of G.projs) {
    if (q.type === 'fire') { g.fillStyle = 'rgba(255,120,30,0.5)'; g.beginPath(); g.arc(q.x, q.y - 14, 14, 0, 7); g.fill(); g.fillStyle = 'rgba(255,230,160,0.95)'; g.beginPath(); g.arc(q.x, q.y - 14, 6, 0, 7); g.fill(); }
    else if (q.type === 'efire') { g.fillStyle = 'rgba(170,60,255,0.5)'; g.beginPath(); g.arc(q.x, q.y - 14, 14, 0, 7); g.fill(); g.fillStyle = 'rgba(240,200,255,0.9)'; g.beginPath(); g.arc(q.x, q.y - 14, 5, 0, 7); g.fill(); }
    else if (q.type === 'wave') { g.save(); g.translate(q.x, q.y - 12); g.rotate(q.ang); g.strokeStyle = `rgba(255,220,160,${Math.min(1, q.life * 2)})`; g.lineWidth = 6; g.beginPath(); g.arc(-10, 0, 26, -1.1, 1.1); g.stroke(); g.restore(); }
    else if (q.type === 'tornado') { g.strokeStyle = 'rgba(255,140,50,0.55)'; g.lineWidth = 3; for (let i = 0; i < 4; i++) { g.beginPath(); g.ellipse(q.x, q.y - 8 - i * 9, 10 + i * 5, 4 + i * 2, 0, G.time * 12 + i, G.time * 12 + i + 4.5); g.stroke(); } }
  }
  // fx
  for (const f of G.fx) {
    const k = f.t / f.dur, a = 1 - k;
    if (f.type === 'arc') { g.save(); g.translate(f.x, f.y - 16); g.rotate(f.ang); g.strokeStyle = hexA(f.color, a * 0.9); g.lineWidth = 14 * a + 2; g.beginPath(); const s0 = f.dir > 0 ? -1.3 : 1.3; g.arc(0, 0, f.r * (0.8 + 0.2 * k), Math.min(s0, s0 + f.dir * 2.6 * Math.min(1, k * 2.5)), Math.max(s0, s0 + f.dir * 2.6 * Math.min(1, k * 2.5))); g.stroke(); g.restore(); }
    if (f.type === 'ring') { g.strokeStyle = hexA(f.color, a); g.lineWidth = 6 * a + 1; g.beginPath(); g.ellipse(f.x, f.y, f.r0 + (f.r1 - f.r0) * k, (f.r0 + (f.r1 - f.r0) * k) * 0.8, 0, 0, 7); g.stroke(); }
    if (f.type === 'bolt') { g.strokeStyle = `rgba(170,220,255,${a})`; g.lineWidth = 2.5; g.beginPath(); g.moveTo(f.x0, f.y0); const n = 6; for (let i = 1; i < n; i++) { const t = i / n; g.lineTo(f.x0 + (f.x1 - f.x0) * t + (Math.random() - 0.5) * 18, f.y0 + (f.y1 - f.y0) * t + (Math.random() - 0.5) * 18); } g.lineTo(f.x1, f.y1); g.stroke(); }
    if (f.type === 'whirl') { g.strokeStyle = `rgba(255,230,190,${a * 0.6})`; g.lineWidth = 5; g.beginPath(); g.ellipse(f.x, f.y - 14, 70, 50, 0, f.a, f.a + 3.5); g.stroke(); g.strokeStyle = `rgba(255,150,60,${a * 0.4})`; g.beginPath(); g.ellipse(f.x, f.y - 14, 84, 60, 0, f.a + 3, f.a + 5.5); g.stroke(); }
    if (f.type === 'pillar') { const gr = g.createLinearGradient(0, f.y - 400, 0, f.y); gr.addColorStop(0, 'rgba(255,230,160,0)'); gr.addColorStop(1, `rgba(255,230,160,${0.6 * a})`); g.fillStyle = gr; g.fillRect(f.x - 26, f.y - 400, 52, 400); }
  }
  // glow particles
  for (const q of G.parts) if (q.glow) { const a = 1 - q.life / q.max; g.fillStyle = q.color; g.globalAlpha = a; g.beginPath(); g.arc(q.x, q.y - q.z, q.size * (0.5 + a * 0.5), 0, 7); g.fill(); }
  g.globalAlpha = 1;
  // warcry aura & player embers
  const p = G.player; if (p.warcryT > 0) { g.fillStyle = `rgba(255,140,40,${0.12 + 0.05 * Math.sin(G.time * 10)})`; g.beginPath(); g.ellipse(p.x, p.y, 34, 16, 0, 0, 7); g.fill(); if (Math.random() < 0.4) burst(p.x + (Math.random() - 0.5) * 30, p.y, 1, '#ff9a3a', 20, { glow: true, vz: 90, life: 0.7, size: 2.5 }); }
}
function drawLabels(g) {
  G.labelRects = [];
  g.font = 'bold 12px Georgia, serif'; g.textAlign = 'center';
  const items = G.ground.filter(o => o.kind === 'item' && o.landed).sort((a, b) => RARITIES[b.item.rarity].rank - RARITIES[a.item.rarity].rank || a.y - b.y);
  const placed = [];
  for (const o of items) {
    const it = o.item; const w = g.measureText(it.name).width + 14, h = 17;
    let x = o.x - w / 2, y = o.y - 34;
    for (let k = 0; k < 12; k++) { if (!placed.some(r => x < r.x + r.w && x + w > r.x && y < r.y + r.h && y + h > r.y)) break; y -= h + 2; }
    const rect = { x, y, w, h, o }; placed.push(rect); G.labelRects.push(rect);
    const col = RARITIES[it.rarity].color, hov = G.hoverItem === o;
    g.globalAlpha = it.rarity === 'common' && !hov ? 0.6 : 1;
    g.fillStyle = hov ? 'rgba(40,30,20,0.95)' : 'rgba(0,0,0,0.78)'; g.fillRect(x, y, w, h);
    if (it.rarity === 'legendary') { g.strokeStyle = col; g.lineWidth = 2; g.strokeRect(x, y, w, h); g.fillStyle = col; g.fillRect(x - 5, y + 5, 4, 7); g.fillRect(x + w + 1, y + 5, 4, 7); }
    else if (it.rarity === 'rare') { g.strokeStyle = 'rgba(255,216,74,0.6)'; g.lineWidth = 1; g.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1); }
    if (hov) { g.strokeStyle = '#fff'; g.lineWidth = 1; g.strokeRect(x + 0.5, y + 0.5, w - 1, h - 1); }
    g.fillStyle = col; g.fillText(it.name, o.x, y + 12.5);
    g.globalAlpha = 1;
  }
}
function drawWorldBars(g) {
  for (const m of G.monsters) {
    if (m.dead || !m.awake || m.boss) continue; if (m.hp >= m.maxHp && !m.elite) continue;
    const w = m.elite && m.elite !== 'minion' ? 46 : 30, x = m.x - w / 2, y = m.y - m.r * 2.4 - (m.type === 'brute' ? 18 : 10);
    g.fillStyle = 'rgba(0,0,0,0.7)'; g.fillRect(x - 1, y - 1, w + 2, 6); g.fillStyle = m.elite === 'rare' ? '#e8c040' : m.elite === 'champion' ? '#5a7adf' : '#c02020'; g.fillRect(x, y, w * Math.max(0, m.hp / m.maxHp), 4);
    if (m.elite && m.elite !== 'minion') { g.font = 'bold 11px Georgia, serif'; g.textAlign = 'center'; g.fillStyle = m.elite === 'rare' ? '#ffd84a' : '#8aa8ff'; g.fillText(m.name, m.x, y - 4); }
  }
}

// ---------------- HUD ----------------
function skillIcon(id) {
  if (R.skillIcons[id]) return R.skillIcons[id];
  const S = 46, c = document.createElement('canvas'); c.width = c.height = S; const g = c.getContext('2d');
  const bg = g.createLinearGradient(0, 0, 0, S); bg.addColorStop(0, '#3a2a1e'); bg.addColorStop(1, '#120c08'); g.fillStyle = bg; g.fillRect(0, 0, S, S);
  g.translate(S / 2, S / 2); g.lineCap = 'round'; g.shadowBlur = 8;
  if (id === 'cleave') { g.shadowColor = '#fff0c0'; g.strokeStyle = '#f4e4c0'; g.lineWidth = 5; g.beginPath(); g.arc(-4, 6, 16, -2.6, -0.3); g.stroke(); g.fillStyle = '#d8dce4'; g.save(); g.rotate(-0.8); g.fillRect(-2, -16, 4, 24); g.fillStyle = '#8a6a3a'; g.fillRect(-7, 8, 14, 3); g.restore(); }
  if (id === 'firebrand') { g.shadowColor = '#ff8a2a'; const gr = g.createRadialGradient(4, -4, 2, 0, 0, 16); gr.addColorStop(0, '#fff2b0'); gr.addColorStop(0.5, '#ff8a2a'); gr.addColorStop(1, 'rgba(160,30,0,0)'); g.fillStyle = gr; g.beginPath(); g.arc(4, -4, 14, 0, 7); g.fill(); g.strokeStyle = '#ff6a1a'; g.lineWidth = 4; g.beginPath(); g.moveTo(-14, 14); g.lineTo(-2, 2); g.stroke(); }
  if (id === 'leap') { g.shadowColor = '#ffd0a0'; g.strokeStyle = '#ffd0a0'; g.lineWidth = 4; g.beginPath(); g.moveTo(-15, 12); g.quadraticCurveTo(0, -24, 14, 10); g.stroke(); g.fillStyle = '#ffd0a0'; g.beginPath(); g.moveTo(14, 14); g.lineTo(18, 4); g.lineTo(8, 8); g.fill(); g.strokeStyle = '#a08060'; g.lineWidth = 2; g.beginPath(); g.ellipse(14, 14, 9, 3, 0, 0, 7); g.stroke(); }
  if (id === 'whirl') { g.shadowColor = '#ffe0a0'; g.strokeStyle = '#ffe0a0'; g.lineWidth = 3; for (let i = 0; i < 3; i++) { g.beginPath(); g.arc(0, 0, 6 + i * 5, i * 2, i * 2 + 3.6); g.stroke(); } }
  if (id === 'warcry') { g.shadowColor = '#ffcf6a'; g.strokeStyle = '#ffcf6a'; g.lineWidth = 3; for (let i = 0; i < 3; i++) { g.beginPath(); g.arc(-8, 0, 8 + i * 7, -0.7, 0.7); g.stroke(); } g.fillStyle = '#c04020'; g.beginPath(); g.arc(-12, 0, 6, 0, 7); g.fill(); }
  if (id === 'meteor') { g.shadowColor = '#ff7a2a'; g.strokeStyle = 'rgba(255,120,40,0.8)'; g.lineWidth = 7; g.beginPath(); g.moveTo(14, -16); g.lineTo(-2, 2); g.stroke(); g.fillStyle = '#5a3020'; g.beginPath(); g.arc(-4, 5, 9, 0, 7); g.fill(); g.fillStyle = '#ffb050'; g.beginPath(); g.arc(-6, 3, 3, 0, 7); g.fill(); }
  if (id === 'potion') { g.shadowColor = '#ff3a4a'; g.fillStyle = '#b01828'; g.beginPath(); g.arc(0, 5, 11, 0, 7); g.fill(); g.fillStyle = '#ccc'; g.fillRect(-4, -14, 8, 9); g.fillStyle = '#7a5a3a'; g.fillRect(-5, -17, 10, 4); g.fillStyle = 'rgba(255,220,220,0.6)'; g.beginPath(); g.arc(-4, 1, 3, 0, 7); g.fill(); }
  return (R.skillIcons[id] = c);
}
function drawOrb(g, cx, cy, r, frac, c1, c2, label) {
  g.save();
  g.fillStyle = '#0a0606'; g.beginPath(); g.arc(cx, cy, r, 0, 7); g.fill();
  g.beginPath(); g.arc(cx, cy, r - 3, 0, 7); g.clip();
  const top = cy + r - frac * 2 * r;
  const gr = g.createLinearGradient(0, cy - r, 0, cy + r); gr.addColorStop(0, c1); gr.addColorStop(1, c2); g.fillStyle = gr;
  g.beginPath(); g.moveTo(cx - r, cy + r); for (let x = -r; x <= r; x += 4) g.lineTo(cx + x, top + Math.sin(x * 0.12 + G.time * 3) * 2.5); g.lineTo(cx + r, cy + r); g.closePath(); g.fill();
  g.restore();
  const gl = g.createRadialGradient(cx - r * 0.35, cy - r * 0.45, 2, cx - r * 0.2, cy - r * 0.3, r * 0.8); gl.addColorStop(0, 'rgba(255,255,255,0.35)'); gl.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gl; g.beginPath(); g.arc(cx, cy, r - 3, 0, 7); g.fill();
  g.strokeStyle = '#8a6a3a'; g.lineWidth = 4; g.beginPath(); g.arc(cx, cy, r, 0, 7); g.stroke(); g.strokeStyle = '#2a1a0e'; g.lineWidth = 1.5; g.beginPath(); g.arc(cx, cy, r + 2.5, 0, 7); g.stroke();
  g.font = 'bold 13px Georgia, serif'; g.textAlign = 'center'; g.lineWidth = 3; g.strokeStyle = '#000'; g.strokeText(label, cx, cy + 5); g.fillStyle = '#f4e8d0'; g.fillText(label, cx, cy + 5);
}
function drawHUD(g) {
  const W = R.W, H = R.H, p = G.player, h = G.hero, s = G.stats;
  if (G.touch) return drawTouchHUD(g);
  const sf = R.safe, T = G.touch;
  if (!T) {
  // bottom panel
  const slots = ['cleave', 'firebrand', 'leap', 'whirl', 'warcry', 'meteor', 'potion'];
  const sw = 50, gap = 6, pw = slots.length * (sw + gap) + 40, px = W / 2 - pw / 2, py = H - 76;
  const pg = g.createLinearGradient(0, py, 0, H); pg.addColorStop(0, '#2a1f17'); pg.addColorStop(1, '#0c0806'); g.fillStyle = pg; g.fillRect(px - 70, py - 8, pw + 140, 84);
  g.strokeStyle = '#7a5a30'; g.lineWidth = 2; g.strokeRect(px - 70, py - 8, pw + 140, 84);
  // xp bar
  const xpf = h.xp / xpNeeded(h.level); g.fillStyle = '#100a06'; g.fillRect(px - 60, py - 4, pw + 120, 6); g.fillStyle = '#c9a046'; g.fillRect(px - 60, py - 4, (pw + 120) * xpf, 6);
  drawOrb(g, px - 120, H - 66, 62, Math.max(0, p.hp / p.maxHp), '#ff4a4a', '#6a0a0a', `${Math.ceil(p.hp)} / ${p.maxHp}`);
  drawOrb(g, px + pw + 120, H - 66, 62, p.ember / 100, '#ffb040', '#7a2a00', `${Math.floor(p.ember)} Ember`);
  slots.forEach((id, i) => {
    const x = px + 20 + i * (sw + gap), y = py + 10;
    g.drawImage(skillIcon(id), x, y, sw, sw);
    const isPot = id === 'potion', sk = SKILLS[id];
    const locked = !isPot && h.level < sk.unlock;
    const cdMax = isPot ? 12 : sk.cd ? sk.cd * (1 - s.cdr) : 0, cd = isPot ? p.cds.potion : (p.cds[id] || 0);
    if (cd > 0 && cdMax) { g.fillStyle = 'rgba(0,0,0,0.65)'; g.beginPath(); g.moveTo(x + sw / 2, y + sw / 2); g.arc(x + sw / 2, y + sw / 2, sw, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (cd / cdMax)); g.closePath(); g.save(); g.beginPath(); g.rect(x, y, sw, sw); g.clip(); g.beginPath(); g.moveTo(x + sw / 2, y + sw / 2); g.arc(x + sw / 2, y + sw / 2, sw, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (cd / cdMax)); g.closePath(); g.fill(); g.restore(); g.font = 'bold 16px Georgia'; g.fillStyle = '#fff'; g.textAlign = 'center'; g.fillText(cd.toFixed(cd < 1 ? 1 : 0), x + sw / 2, y + sw / 2 + 6); }
    if (!locked && sk && sk.cost && p.ember < sk.cost) { g.fillStyle = 'rgba(60,0,0,0.5)'; g.fillRect(x, y, sw, sw); }
    if (id === 'whirl' && p.whirl) { g.strokeStyle = '#ffd080'; g.lineWidth = 3; g.strokeRect(x + 1, y + 1, sw - 2, sw - 2); }
    if (locked) { g.fillStyle = 'rgba(0,0,0,0.75)'; g.fillRect(x, y, sw, sw); g.font = '11px Georgia'; g.fillStyle = '#aa9a80'; g.textAlign = 'center'; g.fillText('Lv ' + sk.unlock, x + sw / 2, y + sw / 2 + 4); }
    g.strokeStyle = '#8a6a3a'; g.lineWidth = 1.5; g.strokeRect(x, y, sw, sw);
    const key = isPot ? 'Q' : sk.key; g.font = 'bold 11px Georgia'; g.textAlign = 'left'; g.fillStyle = '#000'; g.fillRect(x + 1, y + sw - 14, g.measureText(key).width + 6, 13); g.fillStyle = '#f0d8a0'; g.fillText(key, x + 4, y + sw - 4);
  });
  }
  else drawTouchBottom(g);
  // top-left info
  g.save(); g.translate(sf.l, sf.t);
  g.textAlign = 'left'; g.font = 'bold 16px Georgia, serif'; g.fillStyle = '#e8d6b0';
  g.fillText(`Floor ${h.floor} — ${G.dun.biome.name}`, 16, 28);
  g.font = '13px Georgia, serif'; g.fillStyle = h.tier ? '#ff9a5a' : '#bfae90'; g.fillText(`Difficulty: ${TIERS[h.tier]}`, 16, 48);
  if (h.pact !== 'none') { g.fillStyle = '#c99aff'; g.fillText(curPact().name, 16, 66); }
  g.fillStyle = '#ffd34a'; g.fillText(`Gold: ${h.gold.toLocaleString()}`, 16, h.pact !== 'none' ? 84 : 66);
  g.fillStyle = '#bfae90'; g.fillText(`Level ${h.level} Ashguard   ·   Damage ${fmtNum(s.dps)}   ·   Toughness ${fmtNum(s.toughness)}`, 16, h.pact !== 'none' ? 102 : 84);
  if (p.warcryT > 0) { g.fillStyle = '#ffcf6a'; g.fillText(`War Cry ${p.warcryT.toFixed(1)}s`, 16, h.pact !== 'none' ? 120 : 102); }
  g.restore();
  drawMinimap(g);
  drawTargetFrame(g);
  // messages
  g.font = '13px Georgia, serif'; g.textAlign = 'left';
  G.msgs.forEach((m, i) => { const a = Math.min(1, (5 - m.t) / 1); g.globalAlpha = a; g.lineWidth = 3; g.strokeStyle = '#000'; const y = (T ? H - 56 - sf.b : H - 110) - (G.msgs.length - 1 - i) * 18; g.strokeText(m.text, 16 + sf.l, y); g.fillStyle = m.color; g.fillText(m.text, 16 + sf.l, y); });
  g.globalAlpha = 1;
  // banner
  if (G.banner) { const b = G.banner, a = Math.min(1, b.t * 3, (b.dur - b.t) * 2); g.globalAlpha = Math.max(0, a); g.textAlign = 'center'; g.font = 'bold 34px Georgia, serif'; g.lineWidth = 5; g.strokeStyle = '#000'; g.strokeText(b.title, W / 2, H * 0.22); g.fillStyle = b.color; g.fillText(b.title, W / 2, H * 0.22); g.font = 'italic 17px Georgia, serif'; g.strokeText(b.sub, W / 2, H * 0.22 + 30); g.fillStyle = '#d8c8a8'; g.fillText(b.sub, W / 2, H * 0.22 + 30); g.globalAlpha = 1; }
  if (G.dead) { g.fillStyle = 'rgba(40,0,0,0.5)'; g.fillRect(0, 0, W, H); g.textAlign = 'center'; g.font = 'bold 54px Georgia, serif'; g.fillStyle = '#c02020'; g.fillText('YOU HAVE DIED', W / 2, H * 0.42); g.font = '18px Georgia, serif'; g.fillStyle = '#e8d6b0'; g.fillText(`Returning to the floor entrance in ${Math.max(0, 3 - G.deadT).toFixed(1)}s — no items lost`, W / 2, H * 0.42 + 40); }
  // hint
  if (G.hero.playTime < 25) { g.textAlign = 'center'; g.font = '13px Georgia, serif'; g.fillStyle = 'rgba(232,214,176,0.75)'; g.textAlign = T ? 'left' : 'center'; g.fillText(T ? 'Drag left side to move · hold the big button to attack · tap loot' : 'Click to move/attack · WASD to move · RMB Firebrand · 1-4 skills · Q potion · I inventory · Space pick up', T ? 16 + sf.l : W / 2, T ? 128 + sf.t : H - 92); }
}
function drawTouchHUD(g) {
  const W = R.W, H = R.H, p = G.player, h = G.hero, sf = R.safe, port = R.portrait;
  // darken the control zone a touch so buttons read against the dungeon
  if (port) { const y0 = Math.max(0, R.ctrlTop - 30), gr = g.createLinearGradient(0, y0, 0, H); gr.addColorStop(0, 'rgba(0,0,0,0)'); gr.addColorStop(1, 'rgba(0,0,0,0.5)'); g.fillStyle = gr; g.fillRect(0, y0, W, H - y0); }
  // compact top-left: one status line + HP / Ember / XP bars  (fixed 150px wide so nothing else has to dodge it)
  const hx = 10 + sf.l, hy = 4 + sf.t, bw = 150;
  R.hudRect = { x: hx, y: hy, w: bw, h: 48 };
  g.textAlign = 'left'; g.lineWidth = 3; g.strokeStyle = '#000';
  let line = `F${h.floor} ${G.dun.biome.name}  ·  ${h.gold.toLocaleString()}g  ·  Lv${h.level}`;
  let fs = 12; g.font = `bold ${fs}px Georgia, serif`; while (g.measureText(line).width > bw && fs > 8) { fs--; g.font = `bold ${fs}px Georgia, serif`; }
  g.strokeText(line, hx, hy + 12); g.fillStyle = '#ecd9b0'; g.fillText(line, hx, hy + 12);
  const bar = (y, hh, f, c1, c2, txt) => {
    g.fillStyle = 'rgba(0,0,0,0.7)'; g.fillRect(hx, y, bw, hh); g.strokeStyle = '#7a5a30'; g.lineWidth = 1; g.strokeRect(hx + 0.5, y + 0.5, bw - 1, hh - 1);
    const gr = g.createLinearGradient(0, y, 0, y + hh); gr.addColorStop(0, c1); gr.addColorStop(1, c2); g.fillStyle = gr; g.fillRect(hx + 1, y + 1, (bw - 2) * Math.max(0, Math.min(1, f)), hh - 2);
    if (txt) { g.font = 'bold 9px Georgia, serif'; g.textAlign = 'center'; g.lineWidth = 2; g.strokeStyle = '#000'; g.strokeText(txt, hx + bw / 2, y + hh - 2.5); g.fillStyle = '#fff'; g.fillText(txt, hx + bw / 2, y + hh - 2.5); g.textAlign = 'left'; }
  };
  bar(hy + 18, 14, p.hp / p.maxHp, '#e03a3a', '#7a0a0a', `${Math.ceil(p.hp)} / ${p.maxHp}`);
  bar(hy + 34, 9, p.ember / 100, '#ffbe50', '#a04a00', '');
  g.fillStyle = 'rgba(0,0,0,0.7)'; g.fillRect(hx, hy + 45, bw, 3); g.fillStyle = '#c9a046'; g.fillRect(hx, hy + 45, bw * Math.min(1, h.xp / xpNeeded(h.level)), 3);
  drawMinimap(g);
  drawTargetFrame(g);
  // messages: stacked just above the whole control zone, left side
  g.font = '12px Georgia, serif'; g.textAlign = 'left'; g.lineWidth = 3; g.strokeStyle = '#000';
  const msgs = G.msgs.slice(-4), baseY = Math.max(120, R.ctrlTop - 8);
  msgs.forEach((m, i) => { g.globalAlpha = Math.min(1, (5 - m.t) / 1); const y = baseY - (msgs.length - 1 - i) * 16; g.strokeText(m.text, 12 + sf.l, y); g.fillStyle = m.color; g.fillText(m.text, 12 + sf.l, y); });
  g.globalAlpha = 1;
  // banner / death — sized for a phone
  const by = port ? R.cy - Math.min(120, H * 0.2) : H * 0.22;
  if (G.banner) { const b = G.banner, a = Math.min(1, b.t * 3, (b.dur - b.t) * 2); g.globalAlpha = Math.max(0, a); g.textAlign = 'center'; g.font = `bold ${port ? 24 : 28}px Georgia, serif`; g.lineWidth = 4; g.strokeStyle = '#000'; g.strokeText(b.title, W / 2, by); g.fillStyle = b.color; g.fillText(b.title, W / 2, by); g.font = 'italic 14px Georgia, serif'; g.strokeText(b.sub, W / 2, by + 24); g.fillStyle = '#d8c8a8'; g.fillText(b.sub, W / 2, by + 24); g.globalAlpha = 1; }
  if (G.dead) { g.fillStyle = 'rgba(40,0,0,0.5)'; g.fillRect(0, 0, W, H); g.textAlign = 'center'; g.font = `bold ${port ? 32 : 40}px Georgia, serif`; g.fillStyle = '#c02020'; g.fillText('YOU HAVE DIED', W / 2, R.cy); g.font = '14px Georgia, serif'; g.fillStyle = '#e8d6b0'; g.fillText(`Back to the floor entrance in ${Math.max(0, 3 - G.deadT).toFixed(1)}s — no items lost`, W / 2, R.cy + 30); }
  // controls hint: shows for a few seconds, then fades away
  const pt = h.playTime;
  if (pt < 11) { const a = pt < 7 ? 1 : Math.max(0, 1 - (pt - 7) / 4); g.globalAlpha = a * 0.85; g.textAlign = 'center'; g.font = '13px Georgia, serif'; g.lineWidth = 3; g.strokeStyle = '#000'; g.fillStyle = '#f0e0c0'; const hy2 = R.cy + 70 / 0.8 * R.Z; ['Drag the lower-left to move', 'Hold ⚔ to attack · tap loot to grab it'].forEach((t, i) => { g.strokeText(t, W / 2, hy2 + i * 18); g.fillText(t, W / 2, hy2 + i * 18); }); g.globalAlpha = 1; }
}
function drawTouchBottom(g) {
  const W = R.W, H = R.H, p = G.player, h = G.hero, sf = R.safe, by = H - 40 - sf.b;
  const xpf = h.xp / xpNeeded(h.level); g.fillStyle = 'rgba(0,0,0,0.6)'; g.fillRect(W / 2 - 110, H - 7 - sf.b, 220, 4); g.fillStyle = '#c9a046'; g.fillRect(W / 2 - 110, H - 7 - sf.b, 220 * xpf, 4);
  drawOrb(g, W / 2 - 46, by, 33, Math.max(0, p.hp / p.maxHp), '#ff4a4a', '#6a0a0a', `${Math.ceil(p.hp)}`);
  drawOrb(g, W / 2 + 46, by, 33, p.ember / 100, '#ffb040', '#7a2a00', `${Math.floor(p.ember)}`);
}
function drawMinimap(g) {
  const d = G.dun, p = G.player, T = G.touch, S = T ? (R.portrait ? 84 : 72) : 190, x0 = R.W - S - (T ? 8 + R.safe.r : 14), y0 = T ? 44 + R.safe.t : 14, sc = T ? 1.8 : 3;
  R.minimapRect = { x: x0, y: y0, w: S, h: S };
  g.fillStyle = 'rgba(8,6,6,0.75)'; g.fillRect(x0, y0, S, S); g.strokeStyle = '#7a5a30'; g.lineWidth = 2; g.strokeRect(x0, y0, S, S);
  g.save(); g.beginPath(); g.rect(x0, y0, S, S); g.clip();
  const pcx = p.x / T, pcy = p.y / T;
  g.fillStyle = 'rgba(150,130,110,0.55)';
  const rr = Math.ceil(S / sc / 2) + 1;
  for (let j = -rr; j <= rr; j++) for (let i = -rr; i <= rr; i++) { const cx = Math.floor(pcx) + i, cy = Math.floor(pcy) + j; if (cx < 0 || cy < 0 || cx >= d.W || cy >= d.H) continue; const k = d.idx(cx, cy); if (!d.explored[k]) continue; if (d.grid[k]) g.fillRect(x0 + S / 2 + (cx - pcx) * sc, y0 + S / 2 + (cy - pcy) * sc, sc, sc); }
  const dot = (wx, wy, c, r) => { const X = x0 + S / 2 + (wx / T - pcx) * sc, Y = y0 + S / 2 + (wy / T - pcy) * sc; g.fillStyle = c; g.beginPath(); g.arc(X, Y, r, 0, 7); g.fill(); };
  if (!d.stairs.hidden && d.explored[d.idx(Math.floor(d.stairs.x / T), Math.floor(d.stairs.y / T))]) dot(d.stairs.x, d.stairs.y, '#b090ff', 4);
  for (const m of G.monsters) { if (m.dead || !d.explored[d.idx(Math.floor(m.x / T), Math.floor(m.y / T))]) continue; dot(m.x, m.y, m.boss ? '#ff3a2a' : m.imp ? '#ffd860' : m.elite === 'rare' ? '#ffd84a' : m.elite === 'champion' ? '#6a8cff' : 'rgba(200,40,40,0.8)', m.boss ? 5 : m.elite && m.elite !== 'minion' ? 3 : 1.5); }
  for (const o of G.ground) if (o.kind === 'item' && o.item.rarity === 'legendary') dot(o.x, o.y, '#ff8a1e', 3.5);
  dot(p.x, p.y, '#fff', 3);
  g.restore();
}
function drawTargetFrame(g) {
  let m = G.hoverMon;
  if (!m && G.bossRef && !G.bossRef.dead && G.bossRef.awake) m = G.bossRef;
  if (!m || m.dead) return;
  const mmW = R.minimapRect ? R.minimapRect.w + 8 + R.safe.r : 0, W = G.touch ? Math.min(250, R.W - 24 - R.safe.l - mmW - 12) : 360, x = G.touch ? 10 + R.safe.l : R.W / 2 - W / 2, y = G.touch ? 58 + R.safe.t : 16, cx = x + W / 2;
  if (G.touch) R.targetRect = { x, y, w: W, h: 44 };
  const col = m.boss ? '#ff8a1e' : m.elite === 'rare' ? '#ffd84a' : m.elite === 'champion' ? '#8aa8ff' : m.imp ? '#ffd860' : '#e8d6b0';
  g.fillStyle = 'rgba(0,0,0,0.75)'; g.fillRect(x, y, W, 22); g.fillStyle = m.boss ? '#9a1a10' : '#8a1a1a'; g.fillRect(x + 2, y + 2, (W - 4) * Math.max(0, m.hp / m.maxHp), 18);
  g.strokeStyle = col; g.lineWidth = 1.5; g.strokeRect(x, y, W, 22);
  g.font = 'bold 14px Georgia, serif'; g.textAlign = 'center'; g.fillStyle = col; g.lineWidth = 3; g.strokeStyle = '#000';
  const nm = m.boss ? m.M.name : m.name || m.M.name; g.strokeText(nm, cx, y + 16); g.fillText(nm, cx, y + 16);
  if (m.affixes.length) { g.font = '12px Georgia, serif'; g.fillStyle = '#c9b48a'; g.fillText(m.affixes.join(' · '), cx, y + 38); }
  if (m.imp) { g.font = '12px Georgia, serif'; g.fillStyle = '#c9b48a'; g.fillText(`Escapes in ${Math.max(0, m.escapeT).toFixed(0)}s`, cx, y + 38); }
}
