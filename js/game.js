// DEEPFALL — core simulation: hero, skills, monsters, elites, boss, loot, progression
const PACTS = [
  { id: 'none', name: 'No Pact', desc: 'A quiet descent. Standard rewards.', cost: 'No cost.', legMult: 1, goldMult: 1, xpMult: 1, hpMult: 1, density: 1, eliteAffix: 0, extraElite: 0 },
  { id: 'embers', name: 'Pact of Embers', desc: 'Legendary chance x2.5.', cost: 'Elites gain +1 affix and one extra elite pack prowls the floor.', legMult: 2.5, goldMult: 1, xpMult: 1, hpMult: 1, density: 1, eliteAffix: 1, extraElite: 1 },
  { id: 'avarice', name: 'Pact of Avarice', desc: 'Gold x3. Gold piles burst bigger.', cost: 'Monsters have +40% life.', legMult: 1, goldMult: 3, xpMult: 1, hpMult: 1.4, density: 1, eliteAffix: 0, extraElite: 0 },
  { id: 'horde', name: 'Pact of the Horde', desc: 'Experience x2.', cost: 'Monster density x1.6.', legMult: 1, goldMult: 1, xpMult: 2, hpMult: 1, density: 1.6, eliteAffix: 0, extraElite: 0 },
];
const PACT_BY_ID = Object.fromEntries(PACTS.map(p => [p.id, p]));
const TIERS = ['Normal', 'Hard', 'Expert', 'Master', 'Torment I', 'Torment II', 'Torment III', 'Torment IV'];

const SKILLS = {
  cleave:    { key: 'LMB', name: 'Cleave', unlock: 1, desc: 'Instant 150° arc for 150% weapon damage. Generates 8 Ember (+2 per extra target).' },
  firebrand: { key: 'RMB', name: 'Firebrand', unlock: 1, cost: 20, desc: 'Hurl a fire bolt that explodes for 210% weapon damage. Costs 20 Ember.' },
  leap:      { key: '1', name: 'Leap', unlock: 2, cd: 7, desc: 'Leap to a location; landing deals 250% weapon damage and knocks enemies back. Cooldown 7s.' },
  whirl:     { key: '2', name: 'Whirlwind', unlock: 3, desc: 'Hold to spin through enemies for 70% weapon damage every 0.15s. Drains 22 Ember/s.' },
  warcry:    { key: '3', name: 'War Cry', unlock: 4, cd: 18, desc: '+30% damage for 6s, restore 40 Ember and 15% life. Cooldown 18s.' },
  meteor:    { key: '4', name: 'Meteor', unlock: 5, cd: 8, cost: 40, desc: 'Call down a meteor for 650% weapon damage and leave burning ground. 40 Ember, cooldown 8s.' },
};

const MTYPES = {
  ghoul:   { name: 'Ghoul', r: 13, hp: 30, spd: 128, dmg: 5, range: 34, windup: 0.26, cd: 1.0, xp: 6, color: '#7f8f6a', kb: 1 },
  archer:  { name: 'Bone Archer', r: 12, hp: 24, spd: 95, dmg: 6, range: 330, windup: 0.55, cd: 1.9, xp: 7, color: '#d9d2bd', kb: 1, ranged: 'arrow', keep: 220 },
  cultist: { name: 'Ash Cultist', r: 13, hp: 36, spd: 85, dmg: 10, range: 360, windup: 0.75, cd: 2.5, xp: 9, color: '#6b3d8a', kb: 1, ranged: 'fireball', keep: 260 },
  brute:   { name: 'Pit Brute', r: 22, hp: 125, spd: 74, dmg: 17, range: 70, windup: 0.8, cd: 2.3, xp: 22, color: '#8a4a3a', kb: 0.25, slam: 78 },
  imp:     { name: 'Hoard Imp', r: 12, hp: 90, spd: 195, dmg: 0, range: 0, windup: 1, cd: 99, xp: 40, color: '#d8b04a', kb: 0.6 },
  boss:    { name: 'Vorgath, the Cinder King', r: 40, hp: 2600, spd: 95, dmg: 26, range: 90, windup: 0.9, cd: 1.6, xp: 600, color: '#5a2420', kb: 0 },
};
const ELITE_AFFIXES = ['Fast', 'Molten', 'Frozen', 'Vortex', 'Plagued', 'Fortified'];
const ELITE_NAME_A = ['Gut', 'Skull', 'Bile', 'Grave', 'Rot', 'Ash', 'Blight', 'Flesh', 'Bone', 'Soot'];
const ELITE_NAME_B = ['ripper', 'gnaw', 'maw', 'render', 'feast', 'hide', 'claw', 'spite', 'monger', 'tooth'];
const ELITE_NAME_C = ['the Vile', 'the Ravenous', 'the Unclean', 'the Burning', 'the Wretched', 'Doomcaller', 'the Hollow', 'Bloodsoaked'];

const G = {
  hero: null, dun: null, player: null, monsters: [], projs: [], parts: [], ground: [], texts: [], hazards: [], fx: [],
  time: 0, hitstop: 0, lastStop: 0, shake: 0, shakeAmp: 0, paused: false, invOpen: false, dialog: null, dead: false, deadT: 0,
  input: { mx: 0, my: 0, wx: 0, wy: 0, lmb: false, rmb: false, keys: {}, shift: false, lmbPressed: false },
  banner: null, msgs: [], stats: null, cam: { x: 0, y: 0 }, bossRef: null, hoverMon: null, hoverItem: null, labelRects: [],
  log: { kills: 0, items: { common: 0, magic: 0, rare: 0, legendary: 0 }, floorsCleared: 0, firstLegTime: null, firstKillTime: null, startTime: 0 },
  // test hooks
  errors: [], touch: false, fxScale: 1, autoLoot: false,
};

function newHero() {
  const h = { v: 1, level: 1, xp: 0, gold: 0, floor: 1, tier: 0, maxTier: 0, pact: 'none', equip: {}, bag: [], loot: newLootState(), kills: 0, deaths: 0, bossKills: 0, playTime: 0, seed: (Math.random() * 1e9) | 0 };
  const w = generateItem(1, 'common', 'weapon'); w.name = 'Ashguard Blade'; w.dmgMin = 7; w.dmgMax = 11; w.aps = 1.3; w.art = 'sword';
  h.equip.weapon = w;
  return h;
}
function xpNeeded(L) { return Math.round(90 * Math.pow(1.33, L - 1)); }
function mlvl() { return G.hero.floor + 2 * G.hero.tier; }
function curPact() { return PACT_BY_ID[G.hero.pact] || PACTS[0]; }
function hasPower(id) { const e = G.hero.equip; for (const s in e) if (e[s] && e[s].power === id) return true; return false; }

function computeStats(equip, level) {
  const s = { dmgMin: 2, dmgMax: 4, aps: 1.1, str: 3 * (level - 1), vit: 0, cc: 5, cd: 50, armor: 0, loh: 0, regen: 1 + level * 0.3, ms: 0, cdr: 0, skill: {}, elite: 0, ias: 0, powers: {} };
  for (const slot of EQUIP_SLOTS) {
    const it = equip[slot]; if (!it) continue;
    if (it.dmgMin) { s.dmgMin = it.dmgMin; s.dmgMax = it.dmgMax; s.aps = it.aps; }
    if (it.armor) s.armor += it.armor;
    const all = it.implicit ? [it.implicit, ...it.affixes] : it.affixes;
    for (const a of all) {
      if (a.k === 'skill') s.skill[a.skill] = (s.skill[a.skill] || 0) + a.v;
      else if (a.k === 'cdr') s.cdr = 1 - (1 - s.cdr) * (1 - a.v / 100);
      else s[a.k] = (s[a.k] || 0) + a.v;
    }
    if (it.power) s.powers[it.power] = true;
  }
  if (s.powers.storm) s.cc += 0;
  s.life = Math.round(110 + 14 * (level - 1) + s.vit * 8);
  s.apsFinal = s.aps * (1 + s.ias / 100);
  const avg = (s.dmgMin + s.dmgMax) / 2;
  s.dps = avg * (1 + s.str / 100) * s.apsFinal * (1 + Math.min(s.cc, 100) / 100 * s.cd / 100);
  const K = 30 * Math.max(1, (G.hero ? mlvl() : level));
  s.mitigation = s.armor / (s.armor + K);
  s.toughness = s.life * (s.armor + K) / K; // EHP — linear in armor (Cheng, Armor Pt 1)
  s.moveSpeed = 215 * (1 + Math.min(s.ms, 40) / 100);
  return s;
}
function refreshStats() {
  const p = G.player; const old = G.stats;
  G.stats = computeStats(G.hero.equip, G.hero.level);
  if (p) { const ratio = old ? p.hp / old.life : 1; p.maxHp = G.stats.life; p.hp = Math.min(p.maxHp, Math.max(1, ratio * p.maxHp)); }
}
// what-if stats for tooltip comparison
function compareItem(it) {
  const e = { ...G.hero.equip }; let slot = it.slot;
  if (slot === 'ring') { const a = e.ring1, b = e.ring2; slot = !a ? 'ring1' : !b ? 'ring2' : (itemScore(a) <= itemScore(b) ? 'ring1' : 'ring2'); }
  const cur = e[slot]; const base = computeStats(e, G.hero.level); e[slot] = it; const nw = computeStats(e, G.hero.level);
  return { slot, cur, dDps: (nw.dps / base.dps - 1) * 100, dTough: (nw.toughness / base.toughness - 1) * 100, base, nw };
}
function itemScore(it) { if (!it) return -1; const c = computeStats({ x: it }, G.hero.level); return c.dps * 0 + (it.affixes.length + RARITIES[it.rarity].rank * 2) + (it.armor || 0) * 0.05; }

// ---------------- floor setup ----------------
function startFloor() {
  const h = G.hero;
  G.dun = new Dungeon(h.floor, h.seed * 31 + h.floor * 7919 + h.tier * 104729);
  G.dun.prerender();
  G.monsters = []; G.projs = []; G.parts = []; G.ground = []; G.texts = []; G.hazards = []; G.fx = []; G.bossRef = null;
  const sp = G.dun.spawn;
  G.player = { x: sp.x, y: sp.y, r: 14, vx: 0, vy: 0, face: -Math.PI / 2, hp: 1, maxHp: 1, ember: 30, cds: { leap: 0, warcry: 0, meteor: 0, potion: 0 }, atkT: 0, swingT: 0, swingDir: 1, whirl: false, whirlTick: 0, tornadoT: 0, leap: null, flash: 0, path: null, target: null, targetItem: null, warcryT: 0, potT: 0, walkPh: 0, invuln: 0, regenAcc: 0 };
  refreshStats(); G.player.hp = G.player.maxHp;
  populate();
  G.dun.reveal(sp.x, sp.y, 10);
  G.cam.x = sp.x; G.cam.y = sp.y;
  const B = G.dun.biome; const tierName = TIERS[h.tier];
  showBanner(G.dun.boss ? `Floor ${h.floor} — ${B.name}` : `Floor ${h.floor} — ${B.name}`, `${tierName}${h.pact !== 'none' ? ' · ' + curPact().name : ''}`);
  saveGame();
}

function populate() {
  const d = G.dun, h = G.hero, pact = curPact(), R = d.R;
  const L = mlvl();
  const types = h.floor === 1 ? ['ghoul', 'ghoul', 'ghoul', 'archer'] : h.floor === 2 ? ['ghoul', 'ghoul', 'archer', 'cultist', 'brute'] : ['ghoul', 'ghoul', 'archer', 'cultist', 'cultist', 'brute', 'brute'];
  if (d.boss) {
    const a = d.arena; const b = spawnMonster('boss', a.cx * T, (a.cy - 2) * T, L);
    b.awake = false; G.bossRef = b; b.phase = 1;
    for (let i = 0; i < 6; i++) { const p = d.randomFloorIn(d.start, 1); spawnMonster('ghoul', p.x, p.y, L); }
    return;
  }
  // dopamine: a pack right next to spawn
  const st = d.start; let packId = 1;
  const nearPack = (cx, cy, n, list, pid) => {
    for (let i = 0; i < n; i++) {
      let x, y, k = 0; do { const a = R() * 6.28, rr = 20 + R() * 70; x = cx + Math.cos(a) * rr; y = cy + Math.sin(a) * rr; } while (d.solidAt(x, y) && k++ < 20);
      if (!d.solidAt(x, y)) { const m = spawnMonster(list[(R() * list.length) | 0], x, y, L); m.pack = pid; }
    }
  };
  { const ang = R() * 6.28; let px = G.dun.spawn.x + Math.cos(ang) * 200, py = G.dun.spawn.y + Math.sin(ang) * 200; if (d.solidAt(px, py)) { const p = d.randomFloorIn(st, 1); px = p.x; py = p.y; } nearPack(px, py, h.floor === 1 ? 7 : 6, ['ghoul', 'ghoul', 'ghoul'], packId++); }
  const rooms = d.rooms.filter(r => r !== st);
  for (const r of rooms) {
    const packs = (1 + (R() < 0.55 ? 1 : 0) + (r.w * r.h > 110 ? 1 : 0));
    for (let k = 0; k < packs; k++) { const c = d.randomFloorIn(r, 2); nearPack(c.x, c.y, Math.round((4 + R() * 5) * pact.density), types, packId++); }
  }
  // elites
  const nElite = 2 + pact.extraElite + (h.floor >= 4 ? 1 : 0);
  const pool = rooms.slice().sort(() => R() - 0.5);
  for (let e = 0; e < nElite && pool.length; e++) {
    const r = pool[e % pool.length]; const c = d.randomFloorIn(r, 2);
    const nAff = (e % 2 === 0 ? 2 : 3) + pact.eliteAffix + (h.floor >= 7 ? 1 : 0);
    const aff = ELITE_AFFIXES.slice().sort(() => R() - 0.5).slice(0, Math.min(5, nAff));
    const baseType = ['ghoul', 'archer', 'cultist', 'brute'][(R() * (h.floor === 1 ? 2 : 4)) | 0];
    const pid = packId++;
    if (e % 2 === 0) { // champion pack (blue)
      const nm = ELITE_NAME_A[(R() * 10) | 0] + ELITE_NAME_B[(R() * 10) | 0];
      for (let i = 0; i < 3; i++) { const m = spawnMonster(baseType, c.x + (i - 1) * 40, c.y + (i % 2) * 30, L); makeElite(m, 'champion', aff, nm); m.pack = pid; }
    } else { // rare (yellow) + minions
      const nm = ELITE_NAME_A[(R() * 10) | 0] + ELITE_NAME_B[(R() * 10) | 0] + ' ' + ELITE_NAME_C[(R() * 8) | 0];
      const m = spawnMonster(baseType, c.x, c.y, L); makeElite(m, 'rare', aff, nm); m.pack = pid;
      for (let i = 0; i < 4; i++) { const a = i * 1.57; const mm = spawnMonster(baseType === 'brute' ? 'ghoul' : baseType, c.x + Math.cos(a) * 50, c.y + Math.sin(a) * 50, L); makeElite(mm, 'minion', [], nm + "'s Minion"); mm.pack = pid; }
    }
  }
  // Hoard Imp: guaranteed on floor 1 (first-2-minute dopamine), else 40%
  if (h.floor === 1 || R() < 0.4) {
    const near = rooms.slice().sort((a, b) => (Math.abs(a.cx - st.cx) + Math.abs(a.cy - st.cy)) - (Math.abs(b.cx - st.cx) + Math.abs(b.cy - st.cy)))[0];
    if (near) { const c = d.randomFloorIn(near, 2); const imp = spawnMonster('imp', c.x, c.y, L); imp.imp = true; imp.escapeT = 18; }
  }
}
function spawnMonster(type, x, y, L) {
  const M = MTYPES[type], pact = curPact(), tier = G.hero.tier;
  if (G.dun && collides(G.dun, x, y, M.r * 0.9)) { // never spawn inside walls: spiral to nearest open spot
    let ok = false; for (let rr = 10; rr < 200 && !ok; rr += 10) for (let a = 0; a < 6.28; a += 0.5) { const nx = x + Math.cos(a) * rr, ny = y + Math.sin(a) * rr; if (!collides(G.dun, nx, ny, M.r * 0.9)) { x = nx; y = ny; ok = true; break; } }
  }
  const hpS = Math.pow(1.2, L - 1) * Math.pow(1.55, tier) * pact.hpMult;
  const dmS = Math.pow(1.17, L - 1) * Math.pow(1.3, tier);
  const m = { type, M, x, y, r: M.r, hp: M.hp * hpS, maxHp: M.hp * hpS, dmg: M.dmg * dmS, spd: M.spd * (0.9 + Math.random() * 0.2), state: 'idle', t: Math.random(), atkCd: Math.random() * 0.8, vx: 0, vy: 0, flash: 0, face: Math.random() * 6.28, elite: null, affixes: [], L, awake: false, ph: Math.random() * 10, size: 1, timers: {}, pack: 0, dead: false, slow: 0, boss: type === 'boss' };
  G.monsters.push(m); return m;
}
function makeElite(m, kind, aff, name) {
  m.elite = kind; m.affixes = aff; m.name = name;
  const hpMul = kind === 'champion' ? 3.2 : kind === 'rare' ? 5.5 : 1.6;
  m.maxHp *= hpMul * (aff.includes('Fortified') ? 1.5 : 1); m.hp = m.maxHp; m.dmg *= kind === 'minion' ? 1.1 : 1.35;
  m.size = kind === 'minion' ? 1.0 : 1.18; m.r *= m.size;
  if (aff.includes('Fast')) m.spd *= 1.45;
  for (const a of aff) m.timers[a] = 1 + Math.random() * 3;
}

// ---------------- messages / juice ----------------
function showBanner(title, sub, color = '#e8d6b0', dur = 3) { G.banner = { title, sub, color, t: 0, dur }; }
function msg(text, color = '#e8d6b0') { G.msgs.push({ text, color, t: 0 }); if (G.msgs.length > 6) G.msgs.shift(); }
function addText(x, y, text, color, size = 16, opts = {}) { G.texts.push({ x, y, vx: (Math.random() - 0.5) * 50, vy: -110 - Math.random() * 40, t: 0, dur: opts.dur || 0.9, text, color, size, crit: opts.crit }); if (G.texts.length > 140) G.texts.shift(); }
function hitStop(s) { const now = G.time; if (s < 0.04 && now - G.lastStop < 0.09) return; G.hitstop = Math.max(G.hitstop, s); G.lastStop = now; }
function shake(amp, dur = 0.1) { G.shakeAmp = Math.max(G.shakeAmp * (G.shake > 0 ? 1 : 0), amp); G.shake = Math.min(0.1, dur); } // Cheng: vertical only, <=0.1s
function burst(x, y, n, color, spd = 220, opts = {}) {
  if (G.fxScale < 1) { n = Math.max(1, Math.round(n * G.fxScale)); }
  for (let i = 0; i < n; i++) {
    const a = (opts.dir != null ? opts.dir + (Math.random() - 0.5) * (opts.spread || 1.2) : Math.random() * 6.28), s = spd * (0.3 + Math.random() * 0.9);
    G.parts.push({ x, y, z: opts.z || 8, vx: Math.cos(a) * s, vy: Math.sin(a) * s, vz: opts.vz != null ? opts.vz * (0.5 + Math.random()) : 0, life: 0, max: (opts.life || 0.5) * (0.6 + Math.random() * 0.8), color, size: (opts.size || 3) * (0.6 + Math.random() * 0.8), glow: !!opts.glow, grav: opts.grav || 0, drag: opts.drag ?? 3, kind: opts.kind || 'spark' });
  }
  const cap = G.fxScale < 1 ? 700 : 1800; if (G.parts.length > cap) G.parts.splice(0, G.parts.length - cap);
}
function fx(o) { o.t = 0; G.fx.push(o); return o; }
function decal(x, y, r, color) { // persistent floor decal (blood/scorch)
  const g = G.dun.floorCtx; if (!g) return; g.save(); g.globalAlpha = 0.6; g.fillStyle = color;
  for (let i = 0; i < 7; i++) { g.beginPath(); g.arc(x + (Math.random() - 0.5) * r * 1.6, y + (Math.random() - 0.5) * r * 1.2, r * (0.2 + Math.random() * 0.5), 0, 7); g.fill(); }
  g.restore();
}

// ---------------- player combat ----------------
function dealDamage(m, mult, opts = {}) {
  if (m.dead) return 0;
  const s = G.stats, p = G.player;
  const roll = s.dmgMin + Math.random() * (s.dmgMax - s.dmgMin);
  const crit = Math.random() * 100 < s.cc;
  let dmg = roll * mult * (1 + s.str / 100) * (1 + ((opts.skill && s.skill[opts.skill]) || 0) / 100 + (m.elite || m.boss ? s.elite / 100 : 0));
  if (p.warcryT > 0) dmg *= 1.3;
  if (crit) dmg *= 1 + s.cd / 100;
  if (m.affixes.includes('Fortified')) dmg *= 0.75;
  dmg = Math.max(1, dmg);
  m.hp -= dmg; m.flash = 0.09; m.awake = true; wakePack(m);
  // knockback
  if (opts.kb) { const a = opts.kbAng ?? Math.atan2(m.y - (opts.fromY ?? p.y), m.x - (opts.fromX ?? p.x)); const k = opts.kb * (m.affixes.includes('Fortified') ? 0 : m.M.kb); m.vx += Math.cos(a) * k; m.vy += Math.sin(a) * k; }
  addText(m.x, m.y - m.r - 10, fmtNum(dmg), crit ? '#ffe14a' : '#ffffff', crit ? 24 : 15, { crit });
  if (s.loh && !opts.noLoh) healPlayer(s.loh * (opts.lohMult ?? 1), true);
  const bloodCol = m.type === 'archer' ? '#e8e0c8' : m.type === 'imp' ? '#ffd860' : '#a01818';
  burst(m.x, m.y, crit ? 8 : 4, bloodCol, crit ? 260 : 180, { life: 0.35, size: 2.5, dir: Math.atan2(m.y - p.y, m.x - p.x), spread: 1.4 });
  if (!opts.quiet) { if (crit) { SFX.crit(); hitStop(0.055); shake(3); } else { SFX.hit(m.type === 'brute' || m.boss); hitStop(0.025); } }
  if (crit && hasPower('storm') && !opts.chain) chainLightning(m);
  if (m.imp) { spawnGold(m.x, m.y, 1, 0.4); }
  if (m.hp <= 0) killMonster(m, opts);
  return dmg;
}
function fmtNum(n) { n = Math.round(n); return n >= 1e6 ? (n / 1e6).toFixed(1) + 'M' : n >= 1e4 ? (n / 1e3).toFixed(1) + 'k' : '' + n; }
function healPlayer(n, quiet) { const p = G.player; const before = p.hp; p.hp = Math.min(p.maxHp, p.hp + n); if (!quiet && p.hp - before > 1) addText(p.x, p.y - 40, '+' + fmtNum(p.hp - before), '#5aff6a', 16); }
function wakePack(m) { if (!m.pack) return; for (const o of G.monsters) if (o.pack === m.pack && !o.awake) o.awake = true; }
function chainLightning(src) {
  let from = src; const hit = new Set([src]);
  for (let i = 0; i < 3; i++) {
    let best = null, bd = 220;
    for (const m of G.monsters) { if (m.dead || hit.has(m)) continue; const d = Math.hypot(m.x - from.x, m.y - from.y); if (d < bd) { bd = d; best = m; } }
    if (!best) break; hit.add(best);
    fx({ type: 'bolt', x0: from.x, y0: from.y - 14, x1: best.x, y1: best.y - 14, dur: 0.18, color: '#9fdcff' });
    dealDamage(best, 0.8, { chain: true, quiet: true, noLoh: true }); from = best;
  }
  SFX.zap();
}
function monstersInArc(x, y, ang, range, half) {
  const out = [];
  for (const m of G.monsters) { if (m.dead) continue; const dx = m.x - x, dy = m.y - y, d = Math.hypot(dx, dy); if (d > range + m.r) continue; let da = Math.atan2(dy, dx) - ang; da = Math.atan2(Math.sin(da), Math.cos(da)); if (Math.abs(da) <= half || d < m.r + 10) out.push(m); }
  return out;
}
function monstersInRadius(x, y, r) { return G.monsters.filter(m => !m.dead && Math.hypot(m.x - x, m.y - y) < r + m.r); }

function canUse(id) { return G.hero.level >= SKILLS[id].unlock; }
function doCleave(ang) {
  const p = G.player; p.face = ang; p.atkT = 1 / G.stats.apsFinal; p.swingT = 0.2; p.swingDir *= -1;
  // NO anticipation: damage + arc on the click frame (Cheng: cut ~180ms wind-up)
  fx({ type: 'arc', x: p.x, y: p.y, ang, r: 82, dur: 0.16, dir: p.swingDir, color: p.warcryT > 0 ? '#ffb060' : '#fff3d8' });
  SFX.swing();
  const hits = monstersInArc(p.x, p.y, ang, 80, 1.31);
  for (const m of hits) dealDamage(m, 1.5, { skill: 'cleave', kb: 260 });
  if (hits.length) p.ember = Math.min(100, p.ember + 8 + 2 * (hits.length - 1));
  if (hasPower('echoes')) G.projs.push({ owner: 'p', type: 'wave', x: p.x, y: p.y, vx: Math.cos(ang) * 560, vy: Math.sin(ang) * 560, r: 26, life: 0.6, mult: 1.5, pierce: true, hit: new Set(), ang });
}
function doFirebrand(tx, ty) {
  const p = G.player; if (p.ember < 20) { noEmber(); return false; }
  p.ember -= 20; p.atkT = 1 / G.stats.apsFinal; const ang = Math.atan2(ty - p.y, tx - p.x); p.face = ang; p.swingT = 0.12;
  const angs = hasPower('splinter') ? [ang - 0.22, ang, ang + 0.22] : [ang];
  for (const a of angs) G.projs.push({ owner: 'p', type: 'fire', x: p.x + Math.cos(a) * 20, y: p.y + Math.sin(a) * 20, vx: Math.cos(a) * 640, vy: Math.sin(a) * 640, r: 9, life: 0.95, mult: 2.1, hit: new Set() });
  SFX.firebolt(); return true;
}
function noEmber() { if (!G._noEmberT || G.time - G._noEmberT > 1.2) { G._noEmberT = G.time; addText(G.player.x, G.player.y - 46, 'Not enough Ember', '#ff9a5a', 13); } }
function explode(x, y, r, mult, opts = {}) {
  const hits = monstersInRadius(x, y, r);
  for (const m of hits) dealDamage(m, mult, { kb: opts.kb ?? 220, fromX: x, fromY: y, skill: opts.skill, quiet: hits.length > 3 && Math.random() < 0.6, lohMult: 0.3 });
  burst(x, y, opts.n || 26, '#ff9a3a', r * 3, { glow: true, life: 0.45, size: 4 });
  burst(x, y, 10, '#ffe0a0', r * 1.5, { glow: true, life: 0.25, size: 5 });
  burst(x, y, 8, 'rgba(40,30,30,0.6)', 80, { life: 1.0, size: 10, kind: 'smoke', drag: 1.5 });
  fx({ type: 'ring', x, y, r0: 10, r1: r, dur: 0.25, color: opts.color || '#ffb050' });
  fx({ type: 'light', x, y, r: r * 3, dur: 0.3, color: '#ff9a40' });
  decal(x, y, r * 0.35, 'rgba(10,6,4,0.5)');
  SFX.explode(r > 100);
  return hits.length;
}
function doLeap(tx, ty) {
  const p = G.player; const d = G.dun;
  let ang = Math.atan2(ty - p.y, tx - p.x), dist = Math.min(340, Math.hypot(tx - p.x, ty - p.y));
  let ex = p.x + Math.cos(ang) * dist, ey = p.y + Math.sin(ang) * dist;
  while (dist > 0 && d.solidAt(ex, ey)) { dist -= 10; ex = p.x + Math.cos(ang) * dist; ey = p.y + Math.sin(ang) * dist; }
  p.leap = { x0: p.x, y0: p.y, x1: ex, y1: ey, t: 0, dur: 0.36 }; p.face = ang; p.path = null; p.target = null;
  p.cds.leap = 7 * (1 - G.stats.cdr); SFX.leap();
}
function landLeap() {
  const p = G.player; const L = p.leap; p.leap = null; p.invuln = 0.1;
  const hits = monstersInRadius(p.x, p.y, 115);
  for (const m of hits) dealDamage(m, 2.5, { skill: 'leap', kb: 520, quiet: hits.length > 2 && Math.random() < 0.6 });
  SFX.slam(); shake(7); hitStop(0.06);
  fx({ type: 'ring', x: p.x, y: p.y, r0: 20, r1: 125, dur: 0.3, color: '#ffd0a0' });
  burst(p.x, p.y, 30, '#9a8a78', 300, { life: 0.5, size: 4, drag: 4 }); burst(p.x, p.y, 10, 'rgba(60,50,40,0.5)', 120, { kind: 'smoke', size: 12, life: 0.9 });
  decal(p.x, p.y, 30, 'rgba(0,0,0,0.35)');
  if (hasPower('cinder')) {
    p.cds.leap = Math.max(0, p.cds.leap - hits.length);
    const n = 8; for (let i = 0; i <= n; i++) { const t = i / n; G.hazards.push({ owner: 'p', type: 'fire', x: L.x0 + (L.x1 - L.x0) * t, y: L.y0 + (L.y1 - L.y0) * t, r: 42, t: 0, dur: 4, mult: 1.2, tick: 0 }); }
  }
}
function doWarcry() {
  const p = G.player; p.cds.warcry = 18 * (1 - G.stats.cdr); p.warcryT = 6; p.ember = Math.min(100, p.ember + 40); healPlayer(p.maxHp * 0.15);
  SFX.warcry(); fx({ type: 'ring', x: p.x, y: p.y, r0: 20, r1: 200, dur: 0.4, color: '#ffcf6a' }); shake(4);
  if (hasPower('warlord')) { explode(p.x, p.y, 220, 4.0, { skill: 'warcry', kb: 400, n: 50 }); }
}
function doMeteor(tx, ty) {
  const p = G.player; if (p.ember < 40) { noEmber(); return; }
  p.ember -= 40; p.cds.meteor = 8 * (1 - G.stats.cdr); p.face = Math.atan2(ty - p.y, tx - p.x);
  const spots = [{ x: tx, y: ty, r: 125, mult: 6.5, delay: 0.55 }];
  if (hasPower('fallenstar')) for (let i = 0; i < 3; i++) { const a = i * 2.09 + Math.random(); spots.push({ x: tx + Math.cos(a) * 110, y: ty + Math.sin(a) * 110, r: 85, mult: 3.2, delay: 0.75 + i * 0.15 }); }
  for (const s of spots) G.hazards.push({ owner: 'p', type: 'meteor', x: s.x, y: s.y, r: s.r, t: 0, dur: s.delay, mult: s.mult });
  SFX.meteorFall();
}
function usePotion() {
  const p = G.player; if (p.cds.potion > 0) return; p.cds.potion = 12; p.potT = 0.5; SFX.potion();
  burst(p.x, p.y, 16, '#ff4a5a', 120, { glow: true, life: 0.6, vz: 60, size: 3 });
}

// ---------------- kill & loot ----------------
function killMonster(m, opts = {}) {
  if (m.dead) return; m.dead = true; G.log.kills++; G.hero.kills++;
  if (!G.log.firstKillTime) G.log.firstKillTime = G.time;
  const p = G.player;
  const xpGain = Math.round(m.M.xp * (1 + 0.15 * (m.L - 1)) * (1 + 0.5 * G.hero.tier) * curPact().xpMult * (m.elite === 'champion' ? 4 : m.elite === 'rare' ? 8 : m.elite === 'minion' ? 1.5 : 1));
  gainXp(xpGain);
  const col = m.type === 'archer' ? '#e8e0c8' : m.type === 'imp' ? '#ffd860' : m.type === 'cultist' ? '#7a2a9a' : '#a01818';
  const ang = Math.atan2(m.y - p.y, m.x - p.x);
  burst(m.x, m.y, m.boss ? 80 : 16, col, m.boss ? 500 : 300, { dir: ang, spread: 2.2, life: 0.6, size: 3.5, vz: 160, grav: 600, kind: 'gib' });
  burst(m.x, m.y, 8, m.M.color, 200, { life: 0.5, size: 5, vz: 200, grav: 700, kind: 'gib' });
  if (m.type !== 'archer') decal(m.x, m.y, m.r * 1.1, m.type === 'cultist' ? 'rgba(70,10,80,0.55)' : 'rgba(90,0,0,0.6)');
  else decal(m.x, m.y, m.r * 0.8, 'rgba(200,190,170,0.35)');
  fx({ type: 'corpse', x: m.x, y: m.y, r: m.r, color: m.M.color, ang, dur: 2.5, mtype: m.type });
  SFX.kill();
  if (m.elite === 'champion' || m.elite === 'rare' || m.imp) { hitStop(0.09); shake(5); fx({ type: 'light', x: m.x, y: m.y, r: 260, dur: 0.4, color: '#fff0c0' }); }
  if (p.warcryT > 0 && hasPower('warlord')) p.warcryT = Math.min(10, p.warcryT + 0.5);
  if (hasPower('pyre') && !m.boss && (opts.depth || 0) < 3 && Math.random() < 0.35) {
    const depth = (opts.depth || 0) + 1;
    setTimeout(() => { if (!G.dun) return; const hits = monstersInRadius(m.x, m.y, 95); burst(m.x, m.y, 24, '#ff7a2a', 280, { glow: true, life: 0.4 }); fx({ type: 'ring', x: m.x, y: m.y, r0: 10, r1: 95, dur: 0.22, color: '#ff8a3a' }); fx({ type: 'light', x: m.x, y: m.y, r: 200, dur: 0.25, color: '#ff8a40' }); SFX.explode(false);
      const flat = m.maxHp * 0.6; for (const o of hits) { o.hp -= flat; o.flash = 0.09; addText(o.x, o.y - o.r - 10, fmtNum(flat), '#ff9a4a', 15); if (o.hp <= 0) killMonster(o, { depth }); } }, 60);
  }
  if (m.affixes.includes('Molten')) G.hazards.push({ owner: 'm', type: 'bomb', x: m.x, y: m.y, r: 95, t: 0, dur: 1.4, dmg: m.dmg * 2.2 });
  // drops
  const src = m.boss ? 'boss' : m.imp ? 'imp' : m.elite === 'champion' ? 'champion' : m.elite === 'rare' ? 'rareElite' : m.elite === 'minion' ? 'minion' : 'normal';
  let rolls = src === 'boss' ? 10 : src === 'imp' ? 10 : src === 'champion' ? 2 : src === 'rareElite' ? 4 : src === 'minion' ? (Math.random() < 0.5 ? 1 : 0) : (Math.random() < 0.35 ? 1 : 0);
  dropLoot(m.x, m.y, src, rolls, m.L);
  if (src === 'boss') { for (let i = 0; i < 2; i++) dropItem(m.x, m.y, generateItem(m.L, 'legendary', null, drawLegendaryId(G.hero.loot)), 1.0); G.hero.loot.legsFound++; }
  const goldN = src === 'boss' ? 14 : src === 'imp' ? 18 : m.elite && m.elite !== 'minion' ? 4 : Math.random() < 0.4 ? 1 : 0;
  spawnGold(m.x, m.y, goldN, src === 'imp' ? 2 : 1);
  const lowHp = p.hp < p.maxHp * 0.25 ? 3 : 1; // near-loss rig
  if (Math.random() < (m.elite && m.elite !== 'minion' ? 0.6 : 0.06) * lowHp || m.boss) dropGround({ kind: 'globe' }, m.x, m.y);
  if (m.boss) onBossKilled(m);
}
function dropLoot(x, y, src, rolls, L) {
  const ls = G.hero.loot, mods = { tier: G.hero.tier, pactLeg: curPact().legMult };
  for (let i = 0; i < rolls; i++) {
    let rar = rollRarity(src, ls, mods);
    if (rar === 'common' && Math.random() < 0.45 && src === 'normal') continue; // fewer whites on the floor
    const it = generateItem(L, rar, null, rar === 'legendary' ? drawLegendaryId(ls) : undefined);
    dropItem(x, y, it, src === 'imp' || src === 'boss' ? 1.6 : 1);
  }
}
function dropItem(x, y, it, spread = 1) { G.log.items[it.rarity]++; if (it.rarity === 'legendary' && G.log.firstLegTime == null) G.log.firstLegTime = G.time; dropGround({ kind: 'item', item: it }, x, y, spread); }
function spawnGold(x, y, n, mult) { for (let i = 0; i < n; i++) dropGround({ kind: 'gold', amount: Math.max(1, Math.round(4 * mlvl() * (0.6 + Math.random() * 0.8) * mult * curPact().goldMult * (1 + 0.5 * G.hero.tier))) }, x, y, 0.8); }
function dropGround(o, x, y, spread = 1) {
  const d = G.dun; let tx, ty, k = 0;
  do { const a = Math.random() * 6.28, r = (30 + Math.random() * 70) * spread; tx = x + Math.cos(a) * r; ty = y + Math.sin(a) * r; } while (d.solidAt(tx, ty) && k++ < 15);
  if (d.solidAt(tx, ty)) { tx = x; ty = y; }
  o.sx = x; o.sy = y; o.x = tx; o.y = ty; o.t = 0; o.fly = 0.45 + Math.random() * 0.15; o.landed = false; o.ph = Math.random() * 6;
  G.ground.push(o);
}
function onLand(o) {
  if (o.kind === 'item') {
    const r = o.item.rarity;
    if (r === 'legendary') { SFX.legendary(); shake(4); fx({ type: 'light', x: o.x, y: o.y, r: 420, dur: 1.2, color: '#ff9a30' }); burst(o.x, o.y, 40, '#ffb040', 260, { glow: true, life: 0.9, vz: 200, size: 3.5 }); msg(`Legendary: ${o.item.name}`, RARITIES.legendary.color); }
    else if (r === 'rare') { SFX.rareDrop(); burst(o.x, o.y, 14, '#ffe060', 160, { glow: true, life: 0.6, vz: 120 }); }
    else if (r === 'magic') SFX.magicDrop(); else SFX.drop();
  } else if (o.kind === 'gold') SFX.gold();
}
function pickup(o) {
  const h = G.hero; const i = G.ground.indexOf(o); if (i < 0) return false;
  if (o.kind === 'gold') { h.gold += o.amount; addText(o.x, o.y - 10, '+' + o.amount + 'g', '#ffd34a', 13, { dur: 0.6 }); SFX.gold(); }
  else if (o.kind === 'globe') { healPlayer(G.player.maxHp * 0.3); burst(o.x, o.y, 12, '#ff3a4a', 100, { glow: true, life: 0.5 }); SFX.potion(); }
  else {
    if (h.bag.length >= 40) { msg('Inventory is full', '#ff6a5a'); return false; }
    h.bag.push(o.item); SFX.pickup(); msg(`Picked up ${o.item.name}`, RARITIES[o.item.rarity].color);
    if (typeof UI !== 'undefined') UI.refresh();
  }
  G.ground.splice(i, 1); return true;
}
function gainXp(n) {
  const h = G.hero; if (h.level >= 60) return; h.xp += n;
  while (h.xp >= xpNeeded(h.level) && h.level < 60) {
    h.xp -= xpNeeded(h.level); h.level++; refreshStats(); G.player.hp = G.player.maxHp;
    SFX.levelup(); fx({ type: 'ring', x: G.player.x, y: G.player.y, r0: 10, r1: 160, dur: 0.6, color: '#ffe8a0' }); fx({ type: 'pillar', x: G.player.x, y: G.player.y, dur: 1.0, color: '#ffe8a0' });
    burst(G.player.x, G.player.y, 40, '#ffe8a0', 200, { glow: true, vz: 220, life: 0.9 });
    const un = Object.entries(SKILLS).find(([k, s]) => s.unlock === h.level);
    showBanner(`Level ${h.level}`, un ? `New skill: ${un[1].name} [${un[1].key}]` : '+3 Strength, +14 Life', '#ffe8a0', 2.2);
  }
}
function onBossKilled(b) {
  const h = G.hero; h.bossKills++;
  shake(8, 0.1); hitStop(0.25); SFX.bossRoar();
  G.dun.stairs.hidden = false;
  let txt = 'The way down opens.';
  if (h.tier === h.maxTier && h.maxTier < TIERS.length - 1) { h.maxTier++; txt = `Difficulty unlocked: ${TIERS[h.maxTier]}`; }
  showBanner('Vorgath has fallen!', txt, '#ff9a4a', 4);
  saveGame();
}

// ---------------- monster AI ----------------
function damagePlayer(dmg, srcL, opts = {}) {
  const p = G.player; if (G.dead || p.invuln > 0 || p.leap) return;
  const K = 30 * (srcL || mlvl()); const mit = G.stats.armor / (G.stats.armor + K);
  let d = dmg * (1 - mit);
  if (p.hp < p.maxHp * 0.25) d *= 0.65; // rigged near-loss (Cheng: power fantasy is secretly easier)
  p.hp -= d; p.flash = 0.12; SFX.hurt();
  addText(p.x, p.y - 34, '-' + fmtNum(d), '#ff4a4a', 15);
  if (opts.slow) p.slowT = Math.max(p.slowT || 0, opts.slow);
  if (p.hp <= 0) playerDie();
}
function playerDie() {
  const p = G.player; p.hp = 0; G.dead = true; G.deadT = 0; G.hero.deaths++;
  const lost = Math.round(G.hero.gold * 0.05); G.hero.gold -= lost; G.lostGold = lost;
  SFX.death(); burst(p.x, p.y, 40, '#a01818', 260, { vz: 200, grav: 600, kind: 'gib', life: 0.8 });
}
function respawn() {
  const p = G.player, sp = G.dun.spawn; G.dead = false; p.x = sp.x; p.y = sp.y; p.hp = p.maxHp; p.ember = 30; p.path = null; p.target = null; p.invuln = 2;
  G.hazards = G.hazards.filter(h => h.owner === 'p'); G.projs = G.projs.filter(q => q.owner === 'p');
  for (const m of G.monsters) { if (!m.boss) { m.awake = false; m.state = 'idle'; } else { m.hp = Math.min(m.maxHp, m.hp + m.maxHp * 0.25); m.awake = false; } }
  msg(`You lost ${G.lostGold} gold.`, '#ff8a6a');
}
function moveCircle(e, dx, dy) {
  const d = G.dun, r = e.r * 0.85;
  e.x += dx; if (collides(d, e.x, e.y, r)) { e.x -= dx; if (Math.abs(dx) > 0.01) { /* slide */ } }
  e.y += dy; if (collides(d, e.x, e.y, r)) { e.y -= dy; }
}
function collides(d, x, y, r) { return d.solidAt(x - r, y - r) || d.solidAt(x + r, y - r) || d.solidAt(x - r, y + r) || d.solidAt(x + r, y + r); }

function updateMonster(m, dt) {
  const p = G.player, d = G.dun;
  const dx = p.x - m.x, dy = p.y - m.y, dist = Math.hypot(dx, dy);
  m.flash = Math.max(0, m.flash - dt); m.ph += dt;
  // knockback
  if (m.vx || m.vy) { moveCircle(m, m.vx * dt, m.vy * dt); const f = Math.exp(-dt * 9); m.vx *= f; m.vy *= f; if (Math.abs(m.vx) + Math.abs(m.vy) < 5) m.vx = m.vy = 0; }
  if (!m.awake) { if (dist < 480 && (m.boss ? p.y < (d.arena.y + d.arena.h - 1) * T : d.los(m.x, m.y, p.x, p.y))) { m.awake = true; wakePack(m); if (m.boss) { SFX.bossRoar(); showBanner(m.M.name, 'The Cinder King awakens', '#ff6a4a', 2.5); shake(6); } if (m.imp) SFX.imp(); } else return; }
  if (G.dead) return;
  if (m.imp) return updateImp(m, dt, dist);
  if (m.boss) return updateBoss(m, dt, dist);
  updateEliteAffixes(m, dt, dist);
  const M = m.M; const slowMul = m.slow > 0 ? 0.5 : 1; m.slow = Math.max(0, m.slow - dt);
  m.atkCd -= dt;
  if (m.state === 'windup') {
    m.t -= dt;
    if (m.t <= 0) {
      m.state = 'recover'; m.t = 0.3;
      if (M.ranged === 'arrow') { const a = Math.atan2(m.aimY - m.y, m.aimX - m.x); G.projs.push({ owner: 'm', type: 'arrow', x: m.x, y: m.y, vx: Math.cos(a) * 470, vy: Math.sin(a) * 470, r: 6, life: 1.2, dmg: m.dmg, L: m.L, ang: a }); SFX.arrow(); }
      else if (M.ranged === 'fireball') { const a = Math.atan2(p.y - m.y, p.x - m.x); G.projs.push({ owner: 'm', type: 'efire', x: m.x, y: m.y, vx: Math.cos(a) * 240, vy: Math.sin(a) * 240, r: 11, life: 2.2, dmg: m.dmg, L: m.L }); }
      else if (M.slam) { if (Math.hypot(p.x - m.slamX, p.y - m.slamY) < M.slam * m.size + p.r) damagePlayer(m.dmg, m.L); burst(m.slamX, m.slamY, 16, '#9a8a78', 200, { life: 0.4 }); fx({ type: 'ring', x: m.slamX, y: m.slamY, r0: 10, r1: M.slam * m.size, dur: 0.2, color: '#ffccaa' }); SFX.slam(); }
      else { if (dist < M.range + p.r + m.r * 0.5) damagePlayer(m.dmg, m.L); m.lunge = 0.12; }
    }
    return;
  }
  if (m.state === 'recover') { m.t -= dt; if (m.t <= 0) m.state = 'chase'; return; }
  // chase / position
  let want = 0, dir = null;
  const inRange = M.ranged ? dist < M.range && d.los(m.x, m.y, p.x, p.y) : dist < M.range + m.r + p.r - 6;
  if (inRange && m.atkCd <= 0) {
    m.state = 'windup'; m.t = M.windup * (m.affixes.includes('Fast') ? 0.75 : 1); m.atkCd = M.cd * (m.affixes.includes('Fast') ? 0.7 : 1) + Math.random() * 0.4; m.face = Math.atan2(dy, dx);
    if (M.ranged) { m.aimX = p.x; m.aimY = p.y; if (M.ranged === 'fireball') SFX.enemyCast(); }
    if (M.slam) { m.slamX = m.x + Math.cos(m.face) * 40; m.slamY = m.y + Math.sin(m.face) * 40; G.hazards.push({ owner: 'tele', type: 'circle', x: m.slamX, y: m.slamY, r: M.slam * m.size, t: 0, dur: m.t }); SFX.telegraph(); }
    return;
  }
  if (M.ranged) { if (dist > M.keep + 40 || !d.los(m.x, m.y, p.x, p.y)) want = 1; else if (dist < M.keep - 60) want = -1; }
  else if (dist > M.range + m.r + p.r - 10) want = 1;
  if (want === 1) { dir = (dist < 260 && d.los(m.x, m.y, p.x, p.y)) ? [dx / dist, dy / dist] : d.flowDir(m.x, m.y); }
  else if (want === -1) dir = [-dx / dist, -dy / dist];
  if (dir) { const sp = m.spd * slowMul * (want === -1 ? 0.7 : 1); moveCircle(m, dir[0] * sp * dt, dir[1] * sp * dt); m.face = Math.atan2(dy, dx); m.walk = (m.walk || 0) + dt * sp * 0.06; }
}
function updateEliteAffixes(m, dt, dist) {
  if (!m.affixes.length || dist > 650) return; const p = G.player;
  for (const a of m.affixes) {
    m.timers[a] -= dt; if (m.timers[a] > 0) continue;
    if (a === 'Molten') { m.timers[a] = 0.35; G.hazards.push({ owner: 'm', type: 'fire', x: m.x, y: m.y, r: 22, t: 0, dur: 3, dps: m.dmg * 0.9, L: m.L }); }
    if (a === 'Frozen') { m.timers[a] = 5 + Math.random() * 2; for (let i = 0; i < 3; i++) { const ang = Math.random() * 6.28, r = 40 + Math.random() * 90; G.hazards.push({ owner: 'm', type: 'frost', x: p.x + Math.cos(ang) * r, y: p.y + Math.sin(ang) * r, r: 70, t: 0, dur: 1.5, dmg: m.dmg * 1.6, L: m.L }); } }
    if (a === 'Vortex') { m.timers[a] = 7; if (dist > 90 && dist < 420) G.hazards.push({ owner: 'm', type: 'vortex', x: p.x, y: p.y, src: m, t: 0, dur: 0.6 }); }
    if (a === 'Plagued') { m.timers[a] = 4; G.hazards.push({ owner: 'm', type: 'poison', x: p.x + (Math.random() - 0.5) * 60, y: p.y + (Math.random() - 0.5) * 60, r: 60, t: 0, dur: 6, dps: m.dmg * 0.7, L: m.L, delay: 0.7 }); }
    if (a === 'Fast' || a === 'Fortified') m.timers[a] = 99;
  }
}
function updateImp(m, dt, dist) {
  const p = G.player; m.escapeT -= dt; m.ph += dt;
  if (m.escapeT <= 0) { // escapes through a portal
    m.dead = true; fx({ type: 'ring', x: m.x, y: m.y, r0: 40, r1: 2, dur: 0.5, color: '#c080ff' }); burst(m.x, m.y, 30, '#c080ff', 200, { glow: true }); msg('The Hoard Imp escaped!', '#c080ff'); return;
  }
  if (dist < 380) {
    let ax = m.x - p.x, ay = m.y - p.y; const l = Math.hypot(ax, ay) || 1; ax /= l; ay /= l;
    const wob = Math.sin(m.ph * 2.3) * 0.8; const c = Math.cos(wob), s = Math.sin(wob); let vx = ax * c - ay * s, vy = ax * s + ay * c;
    const bx = m.x, by = m.y; moveCircle(m, vx * m.spd * dt, vy * m.spd * dt); if (Math.hypot(m.x - bx, m.y - by) < m.spd * dt * 0.3) { moveCircle(m, -vy * m.spd * dt, vx * m.spd * dt); }
    if (Math.random() < dt * 1.5) SFX.imp();
  }
}
function updateBoss(b, dt, dist) {
  const p = G.player; const enr = b.hp < b.maxHp * 0.2; const ph2 = b.hp < b.maxHp * 0.5;
  if (ph2 && b.phase === 1) { b.phase = 2; showBanner('Vorgath burns hotter!', 'Phase 2', '#ff6a4a', 2); SFX.bossRoar(); shake(6); }
  if (enr && !b.enraged) { b.enraged = true; showBanner('ENRAGE', 'Finish him!', '#ff3a3a', 2); SFX.bossRoar(); }
  const spdM = (ph2 ? 1.25 : 1) * (enr ? 1.25 : 1), dmgM = enr ? 1.5 : 1, cdM = (ph2 ? 0.75 : 1) * (enr ? 0.8 : 1);
  b.ab = b.ab || { slam: 2, charge: 6, nova: 9, summon: 99 };
  for (const k in b.ab) b.ab[k] -= dt;
  b.summons = b.summons || [0.75, 0.5, 0.25];
  if (b.summons.length && b.hp < b.maxHp * b.summons[0]) { b.summons.shift(); b.ab.summon = 0; }
  if (b.state === 'act') {
    b.t -= dt; const A = b.act;
    if (A.kind === 'charge' && b.t <= 0 && !A.going) { A.going = 0.5; SFX.slam(); }
    if (A.going) { A.going -= dt; const sp = 950; const nx = b.x + Math.cos(A.ang) * sp * dt, ny = b.y + Math.sin(A.ang) * sp * dt; if (collides(G.dun, nx, ny, b.r * 0.8)) A.going = 0; else { b.x = nx; b.y = ny; }
      burst(b.x, b.y, 2, '#ff7a3a', 80, { glow: true, life: 0.4 });
      if (!A.hitP && Math.hypot(p.x - b.x, p.y - b.y) < b.r + p.r) { A.hitP = true; damagePlayer(b.dmg * 1.1 * dmgM, b.L); p.vx += Math.cos(A.ang) * 700; p.vy += Math.sin(A.ang) * 700; shake(6); }
      if (A.going <= 0) { b.state = 'chase'; b.recover = 0.6; } return; }
    if (b.t <= 0) {
      if (A.kind === 'slam') { if (Math.hypot(p.x - A.x, p.y - A.y) < A.r + p.r) damagePlayer(b.dmg * 1.4 * dmgM, b.L); SFX.slam(); shake(8); fx({ type: 'ring', x: A.x, y: A.y, r0: 20, r1: A.r, dur: 0.25, color: '#ffb080' }); burst(A.x, A.y, 30, '#ff8a3a', 300, { glow: true }); decal(A.x, A.y, 40, 'rgba(0,0,0,0.4)'); if (ph2) G.hazards.push({ owner: 'm', type: 'fire', x: A.x, y: A.y, r: 70, t: 0, dur: 5, dps: b.dmg * 0.6, L: b.L }); }
      if (A.kind === 'nova') { // ring of fireballs with ONE safe gap that moves each wave (no static solution)
        const n = 26, gap = A.gap; for (let i = 0; i < n; i++) { if (((i - gap + n) % n) < 4) continue; const a = i / n * 6.283; G.projs.push({ owner: 'm', type: 'efire', x: b.x, y: b.y, vx: Math.cos(a) * 230, vy: Math.sin(a) * 230, r: 12, life: 3, dmg: b.dmg * 0.7 * dmgM, L: b.L }); }
        SFX.explode(true); A.waves--; if (A.waves > 0) { b.t = 0.75; A.gap = (A.gap + 5 + ((Math.random() * 4) | 0)) % n; return; }
      }
      if (A.kind === 'summon') { for (let i = 0; i < 6; i++) { const a = i / 6 * 6.28; const mm = spawnMonster(i % 3 === 2 ? 'cultist' : 'ghoul', b.x + Math.cos(a) * 160, b.y + Math.sin(a) * 160, b.L); if (G.dun.solidAt(mm.x, mm.y)) { mm.x = b.x; mm.y = b.y; } mm.awake = true; burst(mm.x, mm.y, 12, '#ff5a3a', 120, { glow: true }); } }
      b.state = 'chase'; b.recover = 0.5;
    }
    return;
  }
  b.recover = Math.max(0, (b.recover || 0) - dt); if (b.recover > 0) return;
  // choose
  const startAct = (kind, t, extra = {}) => { b.state = 'act'; b.t = t; b.act = { kind, ...extra }; SFX.telegraph(); };
  if (b.ab.summon <= 0) { b.ab.summon = 99; startAct('summon', 0.8); G.hazards.push({ owner: 'tele', type: 'circle', x: b.x, y: b.y, r: 170, t: 0, dur: 0.8, soft: true }); return; }
  if (b.ab.nova <= 0) { b.ab.nova = 11 * cdM; startAct('nova', 1.0, { waves: ph2 ? 3 : 2, gap: (Math.random() * 26) | 0 }); return; }
  if (b.ab.charge <= 0 && dist > 160) { b.ab.charge = 7 * cdM; const ang = Math.atan2(p.y - b.y, p.x - b.x); startAct('charge', 0.8, { ang }); G.hazards.push({ owner: 'tele', type: 'line', x: b.x, y: b.y, ang, len: 520, w: b.r * 1.6, t: 0, dur: 0.8 }); return; }
  if (b.ab.slam <= 0 && dist < 260) { b.ab.slam = 3.2 * cdM; const r = 120; startAct('slam', 0.9 / spdM, { x: p.x, y: p.y, r }); G.hazards.push({ owner: 'tele', type: 'circle', x: p.x, y: p.y, r, t: 0, dur: 0.9 / spdM }); return; }
  if (dist > b.r + 30) { const dir = G.dun.los(b.x, b.y, p.x, p.y) ? [(p.x - b.x) / dist, (p.y - b.y) / dist] : G.dun.flowDir(b.x, b.y); if (dir) moveCircle(b, dir[0] * b.spd * spdM * dt, dir[1] * b.spd * spdM * dt); b.face = Math.atan2(p.y - b.y, p.x - b.x); b.walk = (b.walk || 0) + dt * 5; }
  else { b.atkCd = (b.atkCd || 0) - dt; if (b.atkCd <= 0) { b.atkCd = 1.4; damagePlayer(b.dmg * 0.6 * dmgM, b.L); fx({ type: 'arc', x: b.x, y: b.y, ang: b.face, r: b.r + 40, dur: 0.18, dir: 1, color: '#ff8a5a' }); SFX.hit(true); } }
}

// ---------------- main update ----------------
function update(dt) {
  G.time += dt;
  if (G.banner) { G.banner.t += dt; if (G.banner.t > G.banner.dur) G.banner = null; }
  for (const m of G.msgs) m.t += dt; G.msgs = G.msgs.filter(m => m.t < 5);
  if (G.shake > 0) G.shake -= dt;
  if (G.dialog || G.paused) return;
  if (G.hitstop > 0) { G.hitstop -= dt; return; } // freeze frame
  const p = G.player, d = G.dun, inp = G.input, s = G.stats;
  G.hero.playTime += dt;
  if (G.dead) { G.deadT += dt; updateParticles(dt); if (G.deadT > 3) respawn(); return; }
  // cooldowns / regen
  for (const k in p.cds) p.cds[k] = Math.max(0, p.cds[k] - dt);
  p.atkT -= dt; p.swingT -= dt; p.flash = Math.max(0, p.flash - dt); p.invuln = Math.max(0, p.invuln - dt); p.warcryT = Math.max(0, p.warcryT - dt); p.slowT = Math.max(0, (p.slowT || 0) - dt);
  healPlayer(s.regen * dt, true);
  if (p.potT > 0) { p.potT -= dt; healPlayer(p.maxHp * 0.9 * dt, true); }
  // knockback on player
  if (p.vx || p.vy) { moveCircle(p, p.vx * dt, p.vy * dt); const f = Math.exp(-dt * 10); p.vx *= f; p.vy *= f; if (Math.abs(p.vx) + Math.abs(p.vy) < 5) p.vx = p.vy = 0; }
  // leap
  if (p.leap) { const L = p.leap; L.t += dt; const t = Math.min(1, L.t / L.dur); p.x = L.x0 + (L.x1 - L.x0) * t; p.y = L.y0 + (L.y1 - L.y0) * t; p.z = Math.sin(t * Math.PI) * 70; if (t >= 1) { p.z = 0; landLeap(); } }
  else handleInput(dt);
  d.updateFlow(p.x, p.y);
  if (((G.time * 10) | 0) % 2 === 0) d.reveal(p.x, p.y, 9);
  // monsters
  G.hoverMon = null;
  for (const m of G.monsters) { if (m.dead) continue; if (Math.abs(m.x - p.x) > 1300 || Math.abs(m.y - p.y) > 1000) continue; updateMonster(m, dt); }
  // separation
  const act = G.monsters.filter(m => !m.dead && m.awake && Math.abs(m.x - p.x) < 900 && Math.abs(m.y - p.y) < 700);
  for (let i = 0; i < act.length; i++) {
    const a = act[i];
    for (let j = i + 1; j < act.length; j++) { const b = act[j]; const dx = b.x - a.x, dy = b.y - a.y, rr = a.r + b.r; if (Math.abs(dx) > rr || Math.abs(dy) > rr) continue; const dd = Math.hypot(dx, dy) || 0.1; if (dd < rr) { const push = (rr - dd) * 0.5; const ux = dx / dd, uy = dy / dd; if (!a.boss) moveCircle(a, -ux * push, -uy * push); if (!b.boss) moveCircle(b, ux * push, uy * push); } }
    const dx = a.x - p.x, dy = a.y - p.y, dd = Math.hypot(dx, dy) || 0.1, rr = a.r + p.r - 4; if (dd < rr && !p.leap) moveCircle(a, dx / dd * (rr - dd), dy / dd * (rr - dd));
  }
  if (G.monsters.length > 400 || (G.time % 2 < dt)) G.monsters = G.monsters.filter(m => !m.dead);
  updateProjectiles(dt); updateHazards(dt); updateParticles(dt); updateGround(dt);
  for (const f of G.fx) f.t += dt; G.fx = G.fx.filter(f => f.t < f.dur);
  for (const t of G.texts) { t.t += dt; t.x += t.vx * dt; t.y += t.vy * dt; t.vy += 260 * dt; } G.texts = G.texts.filter(t => t.t < t.dur);
  // stairs
  if (!d.stairs.hidden && Math.hypot(p.x - d.stairs.x, p.y - d.stairs.y) < 34 && !G.stairsLock) { G.stairsLock = true; if (typeof UI !== 'undefined') UI.openPact(); }
  if (G.stairsLock && Math.hypot(p.x - d.stairs.x, p.y - d.stairs.y) > 70) G.stairsLock = false;
  // autosave
  G._saveT = (G._saveT || 0) + dt; if (G._saveT > 10) { G._saveT = 0; saveGame(); }
}

function handleInput(dt) {
  const p = G.player, inp = G.input, s = G.stats, d = G.dun;
  const wasd = [inp.keys.KeyW || inp.keys.ArrowUp, inp.keys.KeyS || inp.keys.ArrowDown, inp.keys.KeyA || inp.keys.ArrowLeft, inp.keys.KeyD || inp.keys.ArrowRight];
  let mx = (wasd[3] ? 1 : 0) - (wasd[2] ? 1 : 0), my = (wasd[1] ? 1 : 0) - (wasd[0] ? 1 : 0);
  if (inp.joy) { mx = inp.joy.x; my = inp.joy.y; } // touch joystick (analog direction, normalized below)
  const usingKeys = mx || my;
  const ang = Math.atan2(inp.wy - p.y, inp.wx - p.x);
  const speed = s.moveSpeed * (p.slowT > 0 ? 0.6 : 1) * (p.whirl ? 0.9 : 1);
  // hovered monster
  let hov = null, hd = 1e9; for (const m of G.monsters) { if (m.dead) continue; const dd = Math.hypot(m.x - inp.wx, m.y - inp.wy + m.r * 0.6); if (dd < m.r + 14 && dd < hd) { hd = dd; hov = m; } } G.hoverMon = hov;
  // skills
  const k = inp.keys;
  if (k.Digit1 && canUse('leap') && p.cds.leap <= 0) doLeap(inp.wx, inp.wy);
  if (k.Digit3 && canUse('warcry') && p.cds.warcry <= 0) doWarcry();
  if (k.Digit4 && canUse('meteor') && p.cds.meteor <= 0) doMeteor(inp.wx, inp.wy);
  if (k.KeyQ) usePotion();
  p.whirl = !!(k.Digit2 && canUse('whirl') && p.ember > 0);
  if (k.Digit2 && canUse('whirl') && p.ember <= 0) noEmber();
  if (p.leap) return;
  if (p.whirl) {
    p.ember = Math.max(0, p.ember - 22 * dt); p.whirlTick -= dt; p.face += dt * 22;
    if (p.whirlTick <= 0) { p.whirlTick = 0.15; const hits = monstersInRadius(p.x, p.y, 88); for (const m of hits) dealDamage(m, 0.7, { skill: 'whirl', kb: 60, quiet: true, lohMult: 0.3 }); if (hits.length) { SFX.hit(false); hitStop(0.015); } SFX.whirl(); fx({ type: 'whirl', x: p.x, y: p.y, dur: 0.18, a: p.face }); }
    if (hasPower('maelstrom')) { p.tornadoT -= dt; if (p.tornadoT <= 0) { p.tornadoT = 0.4; const a = Math.random() * 6.28; G.projs.push({ owner: 'p', type: 'tornado', x: p.x, y: p.y, vx: Math.cos(a) * 200, vy: Math.sin(a) * 200, r: 22, life: 2.4, mult: 0.6, tick: 0, pierce: true, hit: new Set() }); } }
    let vx = mx, vy = my; if (!usingKeys) { const dd = Math.hypot(inp.wx - p.x, inp.wy - p.y); if (dd > 20 && inp.lmb) { vx = (inp.wx - p.x) / dd; vy = (inp.wy - p.y) / dd; } else if (dd > 20 && !inp.lmb) { vx = (inp.wx - p.x) / dd; vy = (inp.wy - p.y) / dd; } }
    const l = Math.hypot(vx, vy); if (l) { moveCircle(p, vx / l * speed * dt, vy / l * speed * dt); p.walkPh += dt * 10; }
    return;
  }
  // RMB firebrand
  if (inp.rmb && p.atkT <= 0 && canUse('firebrand')) { p.path = null; doFirebrand(inp.wx, inp.wy); }
  // LMB press: choose intent
  if (inp.lmbPressed) {
    inp.lmbPressed = false;
    const it = G.hoverItem;
    if (it) { p.targetItem = it; p.target = null; p.path = d.path(p.x, p.y, it.x, it.y); }
    else if (hov) { p.target = hov; p.targetItem = null; p.path = null; }
    else { p.target = null; p.targetItem = null; if (!usingKeys && !inp.shift) p.path = d.path(p.x, p.y, inp.wx, inp.wy); }
  }
  if (usingKeys) {
    p.path = null; p.targetItem = null;
    const l = Math.hypot(mx, my); moveCircle(p, mx / l * speed * dt, my / l * speed * dt); p.walkPh += dt * 10; if (!inp.lmb) p.face = Math.atan2(my, mx);
    if (inp.lmb && p.atkT <= 0) { p.target = null; doCleave(hov ? Math.atan2(hov.y - p.y, hov.x - p.x) : ang); }
    return;
  }
  if (inp.lmb && inp.shift && p.atkT <= 0) { p.path = null; doCleave(ang); return; }
  // pick up target item
  if (p.targetItem) {
    const o = p.targetItem;
    if (!G.ground.includes(o)) p.targetItem = null;
    else if (Math.hypot(o.x - p.x, o.y - p.y) < 46) { pickup(o); p.targetItem = null; p.path = null; return; }
  }
  // attack target
  if (p.target) {
    const m = p.target;
    if (m.dead) { p.target = null; if (inp.lmb && G.hoverMon) p.target = G.hoverMon; }
    else {
      const dd = Math.hypot(m.x - p.x, m.y - p.y);
      if (dd < 70 + m.r) { p.path = null; if (p.atkT <= 0) doCleave(Math.atan2(m.y - p.y, m.x - p.x)); return; }
      else { p.path = (!p.path || !p._pt || G.time - p._pt > 0.25) ? (p._pt = G.time, d.path(p.x, p.y, m.x, m.y)) : p.path; }
    }
  } else if (inp.lmb && !p.targetItem && !inp.shift) {
    // holding LMB on ground: follow cursor
    if (hov) { p.target = hov; }
    else if (!p._pt || G.time - p._pt > 0.15) { p._pt = G.time; const dd = Math.hypot(inp.wx - p.x, inp.wy - p.y); p.path = dd > 18 ? (d.los(p.x, p.y, inp.wx, inp.wy) ? [{ x: inp.wx, y: inp.wy }] : d.path(p.x, p.y, inp.wx, inp.wy)) : null; }
  }
  // follow path
  if (p.path && p.path.length) {
    const wp = p.path[0]; const dx = wp.x - p.x, dy = wp.y - p.y, dd = Math.hypot(dx, dy);
    if (dd < 8) p.path.shift();
    else { const st = Math.min(dd, speed * dt); const bx = p.x, by = p.y; moveCircle(p, dx / dd * st, dy / dd * st); p.face = Math.atan2(dy, dx); p.walkPh += dt * 10; if (Math.hypot(p.x - bx, p.y - by) < st * 0.2) p.path.shift(); }
  }
}
function updateProjectiles(dt) {
  const p = G.player, d = G.dun;
  for (const q of G.projs) {
    q.life -= dt;
    if (q.type === 'tornado') { // seek nearest
      let best = null, bd = 400; for (const m of G.monsters) { if (m.dead) continue; const dd = Math.hypot(m.x - q.x, m.y - q.y); if (dd < bd) { bd = dd; best = m; } }
      if (best) { const a = Math.atan2(best.y - q.y, best.x - q.x); q.vx += Math.cos(a) * 900 * dt; q.vy += Math.sin(a) * 900 * dt; const sp = Math.hypot(q.vx, q.vy); if (sp > 260) { q.vx *= 260 / sp; q.vy *= 260 / sp; } }
      q.tick -= dt; if (q.tick <= 0) { q.tick = 0.3; for (const m of monstersInRadius(q.x, q.y, q.r)) dealDamage(m, q.mult, { skill: 'whirl', quiet: true, lohMult: 0.2, kb: 40 }); }
      burst(q.x, q.y, 1, '#ff9a4a', 60, { glow: true, life: 0.35, size: 3 });
    }
    const nx = q.x + q.vx * dt, ny = q.y + q.vy * dt;
    if (d.solidAt(nx, ny)) { if (q.type === 'fire') { explode(q.x, q.y, 70, q.mult, { skill: 'firebrand' }); if (hasPower('splinter')) p.cds.meteor = Math.max(0, p.cds.meteor - 0.5); } else if (q.type === 'efire') burst(q.x, q.y, 10, '#c060ff', 120, { glow: true }); q.life = 0; continue; }
    q.x = nx; q.y = ny;
    if (q.owner === 'p') {
      if (q.type === 'fire') { burst(q.x, q.y, 2, '#ffb050', 40, { glow: true, life: 0.3, size: 4 }); for (const m of G.monsters) { if (m.dead) continue; if (Math.hypot(m.x - q.x, m.y - q.y) < m.r + q.r) { explode(q.x, q.y, 70, q.mult, { skill: 'firebrand' }); if (hasPower('splinter')) p.cds.meteor = Math.max(0, p.cds.meteor - 0.5); q.life = 0; break; } } if (q.life <= 0 && !q.done) { q.done = true; } }
      if (q.type === 'wave') for (const m of G.monsters) { if (m.dead || q.hit.has(m)) continue; if (Math.hypot(m.x - q.x, m.y - q.y) < m.r + q.r) { q.hit.add(m); dealDamage(m, q.mult, { skill: 'cleave', kb: 160, quiet: true, kbAng: q.ang }); } }
    } else {
      if (!G.dead && Math.hypot(p.x - q.x, p.y - q.y) < p.r + q.r) { damagePlayer(q.dmg, q.L); q.life = 0; burst(q.x, q.y, 8, q.type === 'arrow' ? '#ddd' : '#c060ff', 120, { glow: q.type !== 'arrow' }); }
      if (q.type === 'efire') burst(q.x, q.y, 1, '#b050ff', 30, { glow: true, life: 0.3, size: 4 });
    }
  }
  G.projs = G.projs.filter(q => q.life > 0);
}
function updateHazards(dt) {
  const p = G.player;
  for (const h of G.hazards) {
    h.t += dt;
    if (h.owner === 'p') {
      if (h.type === 'meteor' && h.t >= h.dur && !h.done) { h.done = true; explode(h.x, h.y, h.r, h.mult, { skill: 'meteor', kb: 350, n: 50 }); shake(h.r > 100 ? 8 : 5); hitStop(0.05); G.hazards.push({ owner: 'p', type: 'fire', x: h.x, y: h.y, r: h.r * 0.7, t: 0, dur: 3, mult: 0.6, tick: 0 }); }
      if (h.type === 'fire') { h.tick -= dt; if (h.tick <= 0) { h.tick = 0.5; for (const m of monstersInRadius(h.x, h.y, h.r)) dealDamage(m, h.mult * 0.5, { skill: h.r > 60 ? 'meteor' : 'leap', quiet: true, noLoh: true }); } if (Math.random() < dt * 8) burst(h.x + (Math.random() - 0.5) * h.r, h.y + (Math.random() - 0.5) * h.r, 1, '#ff8a3a', 30, { glow: true, life: 0.6, vz: 60, size: 3 }); }
    } else if (h.owner === 'm') {
      const dd = Math.hypot(p.x - h.x, p.y - h.y);
      if ((h.type === 'fire' || h.type === 'poison') && h.t > (h.delay || 0) && dd < h.r + p.r * 0.5) { h.acc = (h.acc || 0) + dt; if (h.acc > 0.25) { h.acc = 0; damagePlayer(h.dps * 0.25, h.L); } }
      if (h.type === 'frost' && h.t >= h.dur && !h.done) { h.done = true; if (dd < h.r + p.r) damagePlayer(h.dmg, h.L, { slow: 1.5 }); burst(h.x, h.y, 20, '#a0e0ff', 200, { glow: true }); SFX.explode(false); }
      if (h.type === 'bomb' && h.t >= h.dur && !h.done) { h.done = true; if (dd < h.r + p.r) damagePlayer(h.dmg, mlvl()); explode(h.x, h.y, 1, 0); }
      if (h.type === 'vortex' && h.t >= h.dur && !h.done) { h.done = true; if (!h.src.dead && !p.leap) { const a = Math.atan2(h.src.y - p.y, h.src.x - p.x), dd2 = Math.hypot(h.src.x - p.x, h.src.y - p.y) - 50; const steps = 10; for (let i = 0; i < steps; i++) moveCircle(p, Math.cos(a) * dd2 / steps, Math.sin(a) * dd2 / steps); burst(p.x, p.y, 20, '#b080ff', 150, { glow: true }); } }
    }
  }
  G.hazards = G.hazards.filter(h => h.type === 'fire' || h.type === 'poison' ? h.t < h.dur : !(h.done || (h.owner === 'tele' && h.t >= h.dur)));
}
function updateParticles(dt) {
  for (const q of G.parts) {
    q.life += dt; const f = Math.exp(-dt * q.drag); q.vx *= f; q.vy *= f; q.x += q.vx * dt; q.y += q.vy * dt;
    if (q.grav) { q.vz -= q.grav * dt; q.z += q.vz * dt; if (q.z < 0) { q.z = 0; q.vz *= -0.3; q.vx *= 0.5; q.vy *= 0.5; } } else if (q.vz) { q.z += q.vz * dt; }
  }
  G.parts = G.parts.filter(q => q.life < q.max);
}
function updateGround(dt) {
  const p = G.player;
  for (const o of G.ground) {
    o.ph += dt;
    if (!o.landed) { o.t += dt; if (o.t >= o.fly) { o.landed = true; onLand(o); } continue; }
    const dd = Math.hypot(o.x - p.x, o.y - p.y);
    if (G.autoLoot && o.kind === 'item' && dd < 72 && o.item.rarity !== 'common') {
      if (G.hero.bag.length < 40) o.pick = true; else if (!G._fullT || G.time - G._fullT > 4) { G._fullT = G.time; msg('Inventory is full - sell some items', '#ff6a5a'); }
    }
    if (o.kind === 'gold' || o.kind === 'globe') {
      if (o.kind === 'gold' && dd < 110 || o.kind === 'globe' && dd < 70 && p.hp < p.maxHp) { const a = Math.atan2(p.y - o.y, p.x - o.x); o.x += Math.cos(a) * 420 * dt; o.y += Math.sin(a) * 420 * dt; }
      if (dd < 24 && (o.kind === 'gold' || p.hp < p.maxHp)) o.pick = true;
    }
  }
  for (const o of G.ground.filter(o => o.pick)) pickup(o);
}

// ---------------- items: equip / sell / gamble ----------------
function equipFromBag(i) {
  const h = G.hero, it = h.bag[i]; if (!it) return;
  let slot = it.slot; if (slot === 'ring') slot = !h.equip.ring1 ? 'ring1' : !h.equip.ring2 ? 'ring2' : compareItem(it).slot;
  const old = h.equip[slot]; h.equip[slot] = it; h.bag.splice(i, 1); if (old) h.bag.splice(i, 0, old);
  refreshStats(); SFX.equip(); saveGame();
  if (it.power) { msg(`${it.name}: ${LEG_BY_ID[it.power].text}`, RARITIES.legendary.color); }
}
function unequip(slot) { const h = G.hero; const it = h.equip[slot]; if (!it || slot === 'weapon') return; if (h.bag.length >= 40) { msg('Inventory is full', '#ff6a5a'); return; } h.bag.push(it); delete h.equip[slot]; refreshStats(); SFX.equip(); }
function sellFromBag(i) { const h = G.hero; const it = h.bag[i]; if (!it) return; h.gold += it.value; h.bag.splice(i, 1); SFX.sell(); }
function sellJunk() { const h = G.hero; let g = 0, n = 0; h.bag = h.bag.filter(it => { if (it.rarity === 'legendary') return true; g += it.value; n++; return false; }); h.gold += g; if (n) SFX.sell(); msg(`Sold ${n} items for ${g} gold`, '#ffd34a'); }
function gambleCost() { return Math.round(150 * mlvl()); }
function gamble(slot) {
  const h = G.hero, c = gambleCost(); if (h.gold < c) { msg('Not enough gold', '#ff6a5a'); return null; } if (h.bag.length >= 40) { msg('Inventory is full', '#ff6a5a'); return null; }
  h.gold -= c; const rar = rollRarity('gamble', h.loot, { tier: h.tier });
  let it; if (rar === 'legendary') { const pool = LEGENDARIES.filter(l => l.slot === slot); it = generateItem(mlvl(), 'legendary', slot, pool[(Math.random() * pool.length) | 0].id); } else it = generateItem(mlvl(), rar, slot);
  h.bag.push(it); G.log.items[it.rarity]++; if (rar === 'legendary') SFX.legendary(); else if (rar === 'rare') SFX.rareDrop(); else SFX.magicDrop(); saveGame(); return it;
}
function descend(pactId, tier) {
  const h = G.hero; h.pact = pactId; h.tier = Math.min(tier, h.maxTier); h.floor++; G.log.floorsCleared++; G.dialog = null; G.stairsLock = false; SFX.stairs(); startFloor();
}

// ---------------- save / load ----------------
const SAVE_KEY = 'deepfall_save_v1';
function saveGame() { try { localStorage.setItem(SAVE_KEY, JSON.stringify(G.hero)); } catch (e) { } }
function loadGame() { try { const s = localStorage.getItem(SAVE_KEY); if (!s) return null; const h = JSON.parse(s); if (h.v !== 1) return null; let mx = 0; for (const it of [...h.bag, ...Object.values(h.equip)]) mx = Math.max(mx, it.uid || 0); ITEM_UID = mx + 1; return h; } catch (e) { return null; } }
function hasSave() { return !!localStorage.getItem(SAVE_KEY); }

// ---------------- drop-rate simulation (test hook) ----------------
function simulateDrops(kills, opts = {}) {
  const ls = newLootState(); const out = { common: 0, magic: 0, rare: 0, legendary: 0, rolls: 0, maxDry: 0, firstLeg: null };
  let dry = 0; const mods = { tier: opts.tier || 0, pactLeg: opts.pactLeg || 1 };
  for (let k = 0; k < kills; k++) {
    const src = opts.src || (k % 40 === 39 ? 'champion' : 'normal');
    const rolls = src === 'normal' ? (Math.random() < 0.35 ? 1 : 0) : 2;
    for (let i = 0; i < rolls; i++) { const r = rollRarity(src, ls, mods); out.rolls++; if (r === 'common' && src === 'normal' && Math.random() < 0.45) continue; out[r]++; if (r === 'legendary') { if (out.firstLeg == null) out.firstLeg = k + 1; out.maxDry = Math.max(out.maxDry, dry); dry = 0; } else dry++; }
  }
  out.maxDryRolls = Math.max(out.maxDry, dry); return out;
}
