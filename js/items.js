// DEEPFALL — items, affixes, legendaries, cascading loot rolls, icons
const RARITIES = {
  common:    { name: 'Common',    color: '#d8d4cc', mult: 1.00, aff: [0, 0], rank: 0 },
  magic:     { name: 'Magic',     color: '#6a8cff', mult: 1.10, aff: [1, 2], rank: 1 },
  rare:      { name: 'Rare',      color: '#ffd84a', mult: 1.20, aff: [3, 4], rank: 2 },
  legendary: { name: 'Legendary', color: '#ff8a1e', mult: 1.35, aff: [4, 4], rank: 3 },
};
const EQUIP_SLOTS = ['weapon', 'helm', 'chest', 'gloves', 'boots', 'amulet', 'ring1', 'ring2'];
const SLOT_LABEL = { weapon: 'Weapon', helm: 'Helm', chest: 'Chest', gloves: 'Gloves', boots: 'Boots', amulet: 'Amulet', ring: 'Ring', ring1: 'Ring', ring2: 'Ring' };
const ARMOR_WEIGHT = { chest: 4, helm: 3, gloves: 3, boots: 3 }; // Cheng's pretty per-slot numbers (Armor Pt 2)
const SKILL_NAMES = { cleave: 'Cleave', firebrand: 'Firebrand', leap: 'Leap', whirl: 'Whirlwind', warcry: 'War Cry', meteor: 'Meteor' };

const BASES = {
  weapon: [
    { n: ['Rusted Sword', 'Iron Sword', 'Runed Longsword', 'Obsidian Blade'], aps: 1.30, f: 1.00, art: 'sword' },
    { n: ['Hatchet', 'War Axe', 'Butcher Axe', 'Ember Cleaver'], aps: 1.15, f: 1.13, art: 'axe' },
    { n: ['Club', 'Flanged Mace', 'Warhammer', 'Doom Maul'], aps: 1.00, f: 1.30, art: 'mace' },
  ],
  helm: [{ n: ['Leather Cap', 'Iron Helm', 'Horned Helm', 'Dread Visage'], art: 'helm' }],
  chest: [{ n: ['Quilted Jerkin', 'Chain Hauberk', 'Plate Cuirass', 'Ashforged Plate'], art: 'chest' }],
  gloves: [{ n: ['Wraps', 'Leather Gloves', 'Gauntlets', 'Talon Fists'], art: 'gloves' }],
  boots: [{ n: ['Sandals', 'Leather Boots', 'Greaves', 'Ironshod Treads'], art: 'boots' }],
  amulet: [{ n: ['Bone Charm', 'Amulet', 'Talisman', 'Star Pendant'], art: 'amulet' }],
  ring: [{ n: ['Copper Ring', 'Silver Band', 'Signet', 'Ember Loop'], art: 'ring' }],
};

// affix: allowed slots, value roller, display
const AFFIXES = {
  str:   { s: ['weapon', 'helm', 'chest', 'gloves', 'boots', 'amulet', 'ring'], roll: (L, r) => Math.round((3 + L * 1.6) * (0.7 + 0.6 * r)), fmt: v => `+${v} Strength`, pre: 'Mighty' },
  vit:   { s: ['helm', 'chest', 'gloves', 'boots', 'amulet', 'ring', 'weapon'], roll: (L, r) => Math.round((2 + L * 1.3) * (0.7 + 0.6 * r)), fmt: v => `+${v} Vitality`, pre: 'Sturdy' },
  cc:    { s: ['helm', 'gloves', 'amulet', 'ring'], roll: (L, r) => +(1.5 + 3.5 * r).toFixed(1), fmt: v => `+${v}% Critical Hit Chance`, pre: 'Keen' },
  cd:    { s: ['weapon', 'gloves', 'amulet', 'ring'], roll: (L, r) => Math.round(8 + 22 * r), fmt: v => `+${v}% Critical Hit Damage`, pre: 'Brutal' },
  ias:   { s: ['weapon', 'gloves', 'amulet', 'ring'], roll: (L, r) => Math.round(3 + 5 * r), fmt: v => `+${v}% Attack Speed`, pre: 'Swift' },
  armor: { s: ['helm', 'chest', 'gloves', 'boots', 'amulet'], roll: (L, r, slot) => Math.round((ARMOR_WEIGHT[slot] || 2) * L * (0.5 + 0.5 * r) + 2), fmt: v => `+${v} Armor`, pre: 'Warded' },
  loh:   { s: ['weapon', 'gloves', 'amulet', 'ring'], roll: (L, r) => Math.round((1 + L * 0.9) * (0.7 + 0.6 * r)), fmt: v => `+${v} Life per Hit`, pre: 'Leeching' },
  regen: { s: ['helm', 'chest', 'amulet', 'ring'], roll: (L, r) => Math.round((1 + L * 0.7) * (0.7 + 0.6 * r)), fmt: v => `+${v} Life per Second`, pre: 'Mending' },
  ms:    { s: ['boots'], roll: (L, r) => Math.round(6 + 6 * r), fmt: v => `+${v}% Movement Speed`, pre: 'Fleet' },
  cdr:   { s: ['helm', 'amulet', 'ring', 'weapon'], roll: (L, r) => Math.round(3 + 5 * r), fmt: v => `Reduces cooldowns by ${v}%`, pre: 'Arcane' },
  skill: { s: ['helm', 'chest', 'boots', 'weapon', 'gloves'], roll: (L, r) => Math.round(10 + 15 * r), fmt: (v, a) => `+${v}% ${SKILL_NAMES[a.skill]} Damage`, pre: 'Ashen' },
  elite: { s: ['weapon', 'amulet', 'ring'], roll: (L, r) => Math.round(6 + 9 * r), fmt: v => `+${v}% Damage to Elites`, pre: "Slayer's" },
};

// Legendary powers change HOW a skill plays (Cheng: every upgrade needs a clear and unique property)
const LEGENDARIES = [
  { id: 'maelstrom', name: 'Maelstrom Edge', slot: 'weapon', base: 0, text: 'Whirlwind spawns seeking fire tornadoes.' },
  { id: 'echoes', name: 'Crown of Echoes', slot: 'helm', text: 'Cleave releases a forward shockwave that pierces enemies for 150% weapon damage.' },
  { id: 'warlord', name: "Warlord's Oath", slot: 'chest', text: 'War Cry unleashes a fire nova (400%). Each kill during War Cry extends it by 0.5s.' },
  { id: 'pyre', name: 'Gauntlets of the Pyre', slot: 'gloves', text: 'Slain enemies have a 35% chance to explode for 60% of their maximum life.' },
  { id: 'cinder', name: 'Cinderstride Greaves', slot: 'boots', text: 'Leap leaves a burning trail. Each enemy hit by Leap reduces its cooldown by 1s.' },
  { id: 'fallenstar', name: 'Heart of the Fallen Star', slot: 'amulet', text: 'Meteor calls down 3 additional meteors around the target.' },
  { id: 'splinter', name: 'Ring of the Splintered Sun', slot: 'ring', text: "Firebrand splits into 3 bolts. Each explosion reduces Meteor's cooldown by 0.5s." },
  { id: 'storm', name: 'Stormcaller Signet', slot: 'ring', text: 'Critical hits call chain lightning that arcs to 3 enemies for 80% weapon damage.' },
];
const LEG_BY_ID = Object.fromEntries(LEGENDARIES.map(l => [l.id, l]));

const RARE_A = ['Doom', 'Grim', 'Blood', 'Storm', 'Bone', 'Soul', 'Dread', 'Ember', 'Rune', 'Wrath', 'Gloom', 'Viper', 'Ash', 'Hate', 'Corpse', 'Skull', 'Raven', 'Cinder'];
const RARE_B = { weapon: ['Edge', 'Bite', 'Song', 'Fang', 'Mangler', 'Reaver'], helm: ['Visage', 'Crown', 'Cowl', 'Mask'], chest: ['Shell', 'Carapace', 'Hide', 'Mantle'], gloves: ['Grasp', 'Fist', 'Claw', 'Hand'], boots: ['Stride', 'Tread', 'Trample', 'Path'], amulet: ['Heart', 'Eye', 'Star', 'Charm'], ring: ['Loop', 'Coil', 'Spiral', 'Band'] };

let ITEM_UID = 1;
const rnd = Math.random;
const pick = a => a[(rnd() * a.length) | 0];

function baseTier(L) { return L < 4 ? 0 : L < 8 ? 1 : L < 13 ? 2 : 3; }

function generateItem(ilvl, rarity, slot, legId) {
  ilvl = Math.max(1, ilvl | 0);
  const R = RARITIES[rarity];
  let leg = null;
  if (rarity === 'legendary') { leg = LEG_BY_ID[legId] || pick(LEGENDARIES); slot = leg.slot; }
  slot = slot || pick(['weapon', 'weapon', 'helm', 'chest', 'gloves', 'boots', 'amulet', 'ring', 'ring']);
  const baseList = BASES[slot];
  const base = leg && slot === 'weapon' ? baseList[(rnd() * 3) | 0] : pick(baseList);
  const it = { uid: ITEM_UID++, slot, rarity, ilvl, art: base.art, baseName: base.n[baseTier(ilvl)], affixes: [] };
  if (slot === 'weapon') {
    const avg = 10 * Math.pow(1.2, ilvl - 1) * base.f * R.mult * (0.9 + 0.2 * rnd());
    it.dmgMin = Math.max(1, Math.round(avg * 0.78)); it.dmgMax = Math.max(it.dmgMin + 1, Math.round(avg * 1.22)); it.aps = base.aps;
  }
  if (ARMOR_WEIGHT[slot]) it.armor = Math.round(ARMOR_WEIGHT[slot] * ilvl * R.mult * (0.9 + 0.2 * rnd()) + ARMOR_WEIGHT[slot] * 2);
  if (slot === 'amulet') it.implicit = { k: 'str', v: Math.round(2 + ilvl * 1.2) };
  if (slot === 'ring') it.implicit = { k: 'cc', v: 1 };
  const n = R.aff[0] + ((rnd() * (R.aff[1] - R.aff[0] + 1)) | 0);
  const pool = Object.keys(AFFIXES).filter(k => AFFIXES[k].s.includes(slot));
  for (let i = 0; i < n && pool.length; i++) {
    const k = pool.splice((rnd() * pool.length) | 0, 1)[0];
    const a = { k, v: AFFIXES[k].roll(ilvl, rnd(), slot) };
    if (k === 'skill') a.skill = pick(Object.keys(SKILL_NAMES));
    it.affixes.push(a);
  }
  if (leg) { it.power = leg.id; it.name = leg.name; }
  else if (rarity === 'rare') it.name = pick(RARE_A) + ' ' + pick(RARE_B[slot]);
  else if (rarity === 'magic') it.name = AFFIXES[it.affixes[0].k].pre + ' ' + it.baseName;
  else it.name = it.baseName;
  it.value = Math.round((5 + ilvl * 3) * [1, 2.5, 6, 20][R.rank]);
  return it;
}

function affixText(a) { return AFFIXES[a.k].fmt(a.v, a); }

// ---------- Cascading loot (Cheng: roll the rarest tier first) ----------
const LOOT_TABLE = {
  //            legendary  rare   magic
  normal:   { leg: 0.006, rare: 0.06, magic: 0.30 },
  champion: { leg: 0.040, rare: 0.30, magic: 0.50 },
  rareElite:{ leg: 0.080, rare: 0.35, magic: 0.50 },
  minion:   { leg: 0.010, rare: 0.10, magic: 0.40 },
  imp:      { leg: 0.060, rare: 1.00, magic: 1.00 }, // min rare
  boss:     { leg: 0.080, rare: 0.45, magic: 0.50 },
  gamble:   { leg: 0.100, rare: 0.40, magic: 1.00 },
};
function newLootState() {
  return { rollsSinceLeg: 0, totalRolls: 0, legsFound: 0, firstLegAt: 18 + ((rnd() * 13) | 0), legBag: [] };
}
// Marble bag for legendary powers: see every power before any repeat
function drawLegendaryId(ls) {
  if (!ls.legBag.length) ls.legBag = LEGENDARIES.map(l => l.id);
  return ls.legBag.splice((rnd() * ls.legBag.length) | 0, 1)[0];
}
// mods: {tier, pactLeg}
function rollRarity(source, ls, mods) {
  const T = LOOT_TABLE[source] || LOOT_TABLE.normal;
  ls.totalRolls++;
  const tierMult = 1 + 0.35 * (mods.tier || 0);
  let legP = T.leg * tierMult * (mods.pactLeg || 1) + 0.0002 * ls.rollsSinceLeg; // progressive probability
  let forced = ls.rollsSinceLeg >= 350 || (ls.legsFound === 0 && ls.totalRolls >= ls.firstLegAt); // pity + predetermination
  if (forced || rnd() < legP) { ls.rollsSinceLeg = 0; ls.legsFound++; return 'legendary'; }
  ls.rollsSinceLeg++;
  if (rnd() < T.rare) return 'rare';
  if (rnd() < T.magic) return 'magic';
  return 'common';
}

// ---------- Procedural item icons (cached data URLs) ----------
const ICON_CACHE = {};
function itemIcon(it) {
  const key = it.art + '|' + it.rarity + '|' + (it.power || '');
  if (ICON_CACHE[key]) return ICON_CACHE[key];
  const S = 64, c = document.createElement('canvas'); c.width = c.height = S; const g = c.getContext('2d');
  const col = RARITIES[it.rarity].color;
  const bg = g.createRadialGradient(S / 2, S / 2, 4, S / 2, S / 2, S * 0.7);
  bg.addColorStop(0, it.rarity === 'legendary' ? '#5a2a08' : it.rarity === 'rare' ? '#4a3f12' : it.rarity === 'magic' ? '#1a2550' : '#2a2724');
  bg.addColorStop(1, '#0b0a09'); g.fillStyle = bg; g.fillRect(0, 0, S, S);
  g.save(); g.translate(S / 2, S / 2); g.lineJoin = 'round'; g.lineCap = 'round';
  const metal = it.rarity === 'legendary' ? '#f3c27a' : it.rarity === 'rare' ? '#e8dca0' : '#b9b6b0';
  const dark = '#3a3530', accent = col;
  g.shadowColor = it.rarity === 'common' ? 'transparent' : col; g.shadowBlur = it.rarity === 'legendary' ? 14 : 7;
  const P = (pts, fill, stroke) => { g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.closePath(); if (fill) { g.fillStyle = fill; g.fill(); } if (stroke) { g.strokeStyle = stroke; g.lineWidth = 2; g.stroke(); } };
  switch (it.art) {
    case 'sword': g.rotate(-Math.PI / 4); P([[-4, -26], [0, -30], [4, -26], [4, 10], [-4, 10]], metal, dark); g.fillStyle = accent; g.fillRect(-12, 10, 24, 5); g.fillStyle = '#5a3a22'; g.fillRect(-3, 15, 6, 12); g.fillStyle = accent; g.beginPath(); g.arc(0, 29, 4, 0, 7); g.fill(); break;
    case 'axe': g.rotate(-Math.PI / 5); g.fillStyle = '#5a3a22'; g.fillRect(-3, -24, 6, 52); P([[2, -22], [20, -30], [24, -10], [20, 8], [2, 0]], metal, dark); g.fillStyle = accent; g.fillRect(-4, -26, 8, 6); break;
    case 'mace': g.rotate(-Math.PI / 5); g.fillStyle = '#5a3a22'; g.fillRect(-3, -8, 6, 36); g.fillStyle = metal; g.beginPath(); g.arc(0, -16, 13, 0, 7); g.fill(); g.strokeStyle = dark; g.stroke(); for (let i = 0; i < 6; i++) { const a = i / 6 * 6.28; P([[Math.cos(a) * 11, -16 + Math.sin(a) * 11], [Math.cos(a + .25) * 20, -16 + Math.sin(a + .25) * 20], [Math.cos(a + .5) * 11, -16 + Math.sin(a + .5) * 11]], accent); } break;
    case 'helm': P([[-20, 8], [-20, -6], [-12, -20], [12, -20], [20, -6], [20, 8], [10, 20], [6, 4], [-6, 4], [-10, 20]], metal, dark); g.fillStyle = '#111'; g.fillRect(-12, -4, 24, 5); g.fillStyle = accent; g.fillRect(-2, -22, 4, 26); if (it.rarity !== 'common') { P([[-20, -6], [-30, -24], [-14, -16]], accent); P([[20, -6], [30, -24], [14, -16]], accent); } break;
    case 'chest': P([[-24, -18], [-10, -24], [10, -24], [24, -18], [20, 2], [14, 0], [14, 24], [-14, 24], [-14, 0], [-20, 2]], metal, dark); g.strokeStyle = accent; g.lineWidth = 3; g.beginPath(); g.moveTo(0, -20); g.lineTo(0, 22); g.moveTo(-12, 6); g.lineTo(12, 6); g.stroke(); break;
    case 'gloves': P([[-14, 24], [-16, -4], [-18, -18], [-12, -20], [-8, -8], [-6, -24], [0, -26], [2, -10], [6, -24], [12, -22], [10, -6], [18, -12], [20, -6], [12, 10], [12, 24]], metal, dark); g.fillStyle = accent; g.fillRect(-15, 14, 28, 5); break;
    case 'boots': P([[-10, -24], [8, -24], [8, 8], [24, 14], [24, 24], [-12, 24]], metal, dark); g.fillStyle = accent; g.fillRect(-11, -8, 20, 4); g.fillRect(-12, 20, 36, 4); break;
    case 'amulet': g.strokeStyle = '#c9a46a'; g.lineWidth = 2; g.beginPath(); g.arc(0, -10, 18, Math.PI * 0.1, Math.PI * 0.9, true); g.stroke(); g.fillStyle = metal; g.beginPath(); g.moveTo(0, -2); g.lineTo(12, 12); g.lineTo(0, 28); g.lineTo(-12, 12); g.closePath(); g.fill(); g.fillStyle = accent; g.beginPath(); g.arc(0, 13, 6, 0, 7); g.fill(); break;
    case 'ring': g.strokeStyle = metal; g.lineWidth = 7; g.beginPath(); g.arc(0, 6, 15, 0, 7); g.stroke(); g.fillStyle = accent; g.beginPath(); g.moveTo(0, -18); g.lineTo(9, -9); g.lineTo(0, 0); g.lineTo(-9, -9); g.closePath(); g.fill(); break;
  }
  g.restore();
  g.strokeStyle = col; g.lineWidth = it.rarity === 'legendary' ? 3 : 2; g.strokeRect(1, 1, S - 2, S - 2);
  return (ICON_CACHE[key] = c.toDataURL());
}
