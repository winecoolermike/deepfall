// DEEPFALL — DOM UI: title, inventory + paper doll, tooltips with comparison, Pact/stairs dialog
const UI = (() => {
  const $ = id => document.getElementById(id);
  let tipFor = null, pactSel = 'none', tierSel = 0, lastGamble = null;
  function esc(s) { return String(s).replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c])); }
  function pct(v) { const s = (v >= 0 ? '+' : '') + v.toFixed(1) + '%'; return `<span class="${v > 0.05 ? 'up' : v < -0.05 ? 'down' : 'flat'}">${s}</span>`; }
  function tooltipHTML(it, opts = {}) {
    const R = RARITIES[it.rarity]; const leg = it.power && LEG_BY_ID[it.power];
    let h = `<div class="tt-name" style="color:${R.color}">${esc(it.name)}</div>`;
    h += `<div class="tt-type">${R.name} ${SLOT_LABEL[it.slot]}${it.slot === 'weapon' ? ' · ' + esc(it.baseName) : ''} <span class="ilvl">· Item Level ${it.ilvl}</span></div>`;
    if (it.dmgMin) { const dps = (it.dmgMin + it.dmgMax) / 2 * it.aps; h += `<div class="tt-big">${dps.toFixed(1)}<small> Damage Per Second</small></div><div class="tt-line">${it.dmgMin}–${it.dmgMax} Damage · ${it.aps.toFixed(2)} Attacks per Second</div>`; }
    if (it.armor) h += `<div class="tt-big">${it.armor}<small> Armor</small></div>`;
    if (it.implicit) h += `<div class="tt-line imp">${affixText(it.implicit)}</div>`;
    for (const a of it.affixes) h += `<div class="tt-aff">◆ ${esc(affixText(a))}</div>`;
    if (leg) h += `<div class="tt-leg">✦ ${esc(leg.text)}</div>`;
    if (opts.equipped) h += `<div class="tt-eq">Equipped</div>`;
    else if (G.hero) {
      const c = compareItem(it);
      h += `<div class="tt-cmp"><div class="cmp-h">If equipped${c.cur ? ' (replacing <span style="color:' + RARITIES[c.cur.rarity].color + '">' + esc(c.cur.name) + '</span>)' : ' (empty slot)'}:</div>`;
      h += `<div>${pct(c.dDps)} Damage &nbsp; ${pct(c.dTough)} Toughness</div>`;
      const diffs = statDiffs(c.base, c.nw); if (diffs) h += `<div class="cmp-d">${diffs}</div>`;
      if (c.cur && c.cur.power && c.cur.power !== it.power) h += `<div class="down">Loses: ${esc(LEG_BY_ID[c.cur.power].name)} power</div>`;
      h += `</div>`;
    }
    h += `<div class="tt-val">${opts.touch ? 'Item value' : opts.ground ? 'Click to pick up' : opts.equipped ? 'Click to unequip' : 'Right-click to equip · Shift-click to sell'} · ${it.value}g</div>`;
    return h;
  }
  function statDiffs(a, b) {
    const rows = [['life', 'Life', 0], ['armor', 'Armor', 0], ['str', 'Strength', 0], ['cc', 'Crit Chance', 1, '%'], ['cd', 'Crit Damage', 0, '%'], ['apsFinal', 'Attacks/s', 2], ['loh', 'Life per Hit', 0], ['regen', 'Life/s', 1], ['ms', 'Move Speed', 0, '%'], ['elite', 'Elite Damage', 0, '%']];
    const out = [];
    for (const [k, n, dp, suf = ''] of rows) { const d = (b[k] || 0) - (a[k] || 0); if (Math.abs(d) < 0.005) continue; out.push(`<span class="${d > 0 ? 'up' : 'down'}">${d > 0 ? '+' : ''}${d.toFixed(dp)}${suf} ${n}</span>`); }
    return out.join(' · ');
  }
  function showTip(html, x, y) {
    const t = $('tooltip'); t.innerHTML = html; t.style.display = 'block';
    const r = t.getBoundingClientRect(); let tx = x + 18, ty = y + 12;
    if (tx + r.width > innerWidth - 8) tx = x - r.width - 18; if (ty + r.height > innerHeight - 8) ty = innerHeight - r.height - 8; if (ty < 8) ty = 8;
    t.style.left = tx + 'px'; t.style.top = ty + 'px';
  }
  function hideTip() { $('tooltip').style.display = 'none'; tipFor = null; }
  function cell(it, attrs) { return `<div class="cell ${it ? 'r-' + it.rarity : 'empty'}" ${attrs}>${it ? `<img src="${itemIcon(it)}">` : ''}</div>`; }
  function refresh() {
    if (!G.invOpen) return;
    const h = G.hero, s = G.stats;
    $('inv-title').textContent = `Ashguard — Level ${h.level}`; $('autoloot').textContent = 'Auto-loot: ' + (G.autoLoot ? 'ON' : 'OFF');
    $('doll').innerHTML = EQUIP_SLOTS.map(sl => `<div class="dslot"><div class="dlabel">${SLOT_LABEL[sl]}</div>${cell(h.equip[sl], `data-eq="${sl}"`)}</div>`).join('');
    const K = 30 * mlvl();
    $('stats').innerHTML = [
      ['Damage', fmtNum(s.dps)], ['Toughness', fmtNum(s.toughness)], ['Life', s.life], ['Armor', `${s.armor} (${(s.mitigation * 100).toFixed(1)}%)`],
      ['Strength', s.str], ['Crit Chance', s.cc.toFixed(1) + '%'], ['Crit Damage', s.cd + '%'], ['Attacks/s', s.apsFinal.toFixed(2)],
      ['Life per Hit', s.loh], ['Cooldowns', '-' + (s.cdr * 100).toFixed(0) + '%'], ['Move Speed', '+' + s.ms + '%'], ['Gold', h.gold.toLocaleString()],
    ].map(([k, v]) => `<div><span>${k}</span><b>${v}</b></div>`).join('') + `<div class="kfoot">Mitigation = Armor / (Armor + ${K}) — K = 30 × monster level</div>`;
    let bag = ''; for (let i = 0; i < 40; i++) bag += cell(h.bag[i], `data-bag="${i}"`);
    $('bag').innerHTML = bag;
    const pw = Object.keys(s.powers); $('powers').innerHTML = pw.length ? pw.map(id => `<div>✦ <b>${LEG_BY_ID[id].name}</b>: ${LEG_BY_ID[id].text}</div>`).join('') : '<div class="dim">No legendary powers equipped yet. Legendaries change how your skills work.</div>';
  }
  function toggleInv(force) {
    G.invOpen = force ?? !G.invOpen; document.body.classList.toggle('inv-open', G.invOpen); $('inventory').style.display = G.invOpen ? 'flex' : 'none'; hideTip(); closeDetail(); refresh();
  }
  function bindInv() {
    const inv = $('inventory');
    inv.addEventListener('mousemove', e => {
      if (G.touch) return;
      const c = e.target.closest('.cell'); if (!c || c.classList.contains('empty')) { hideTip(); return; }
      const h = G.hero; let it, eq = false;
      if (c.dataset.bag != null) it = h.bag[+c.dataset.bag]; else { it = h.equip[c.dataset.eq]; eq = true; }
      if (it) showTip(tooltipHTML(it, { equipped: eq }), e.clientX, e.clientY);
    });
    inv.addEventListener('mouseleave', hideTip);
    inv.addEventListener('contextmenu', e => { e.preventDefault(); const c = e.target.closest('.cell'); if (c && c.dataset.bag != null) { equipFromBag(+c.dataset.bag); hideTip(); refresh(); } });
    inv.addEventListener('click', e => {
      const c = e.target.closest('.cell'); if (!c) return;
      if (G.touch) { if (c.classList.contains('empty')) return; SFX.click(); openDetail(c.dataset.bag != null ? { bag: +c.dataset.bag } : { eq: c.dataset.eq }); return; }
      if (c.dataset.bag != null) { const i = +c.dataset.bag; if (e.shiftKey || e.ctrlKey) sellFromBag(i); else equipFromBag(i); }
      else if (c.dataset.eq) unequip(c.dataset.eq);
      hideTip(); refresh();
    });
    $('sell-junk').onclick = () => { sellJunk(); refresh(); };
    $('inv-close').onclick = () => toggleInv(false);
    $('autoloot').onclick = () => { G.autoLoot = !G.autoLoot; SFX.click(); refresh(); };
    $('d-close').onclick = closeDetail;
    $('detail').addEventListener('click', e => { if (e.target.id === 'detail') closeDetail(); });
    $('d-equip').onclick = () => { if (detailRef && detailRef.bag != null) { equipFromBag(detailRef.bag); } closeDetail(); refresh(); };
    $('d-sell').onclick = () => { if (detailRef && detailRef.bag != null) { sellFromBag(detailRef.bag); } closeDetail(); refresh(); };
    $('d-unequip').onclick = () => { if (detailRef && detailRef.eq) unequip(detailRef.eq); closeDetail(); refresh(); };
  }
  // ---------------- touch item detail (tap an item: tooltip + compare + Equip/Sell) ----------------
  let detailRef = null;
  function openDetail(ref) {
    const h = G.hero; const it = ref.bag != null ? h.bag[ref.bag] : h.equip[ref.eq]; if (!it) return;
    detailRef = ref; const eq = ref.eq != null;
    $('d-body').innerHTML = tooltipHTML(it, { equipped: eq, touch: true });
    $('d-equip').style.display = eq ? 'none' : 'block'; $('d-sell').style.display = eq ? 'none' : 'block';
    $('d-sell').textContent = `Sell (${it.value}g)`;
    $('d-unequip').style.display = eq && ref.eq !== 'weapon' ? 'block' : 'none';
    $('detail').style.display = 'flex'; G.detailOpen = true;
  }
  function closeDetail() { $('detail').style.display = 'none'; detailRef = null; G.detailOpen = false; }
  // ---------------- stairs / pact ----------------
  function openPact() {
    G.dialog = 'pact'; pactSel = G.hero.pact || 'none'; tierSel = G.hero.tier; lastGamble = null; renderPact(); $('pact').style.display = 'flex'; SFX.click();
  }
  function renderPact() {
    const h = G.hero;
    $('pact-title').textContent = `The stairs descend to Floor ${h.floor + 1}${(h.floor + 1) % 3 === 0 ? ' — a boss waits below' : ''}`;
    $('pacts').innerHTML = PACTS.map(p => `<div class="pcard ${pactSel === p.id ? 'sel' : ''}" data-p="${p.id}"><h3>${p.name}</h3><div class="pd">${p.desc}</div><div class="pc">${p.cost}</div></div>`).join('');
    $('tiers').innerHTML = TIERS.map((t, i) => `<button class="tbtn ${i === tierSel ? 'sel' : ''}" data-t="${i}" ${i > h.maxTier ? 'disabled title="Defeat the boss on the previous tier"' : ''}>${t}${i > h.maxTier ? ' 🔒' : ''}</button>`).join('');
    const t = tierSel; $('tier-info').textContent = `Monster life ×${Math.pow(1.55, t).toFixed(2)}, damage ×${Math.pow(1.3, t).toFixed(2)} · Legendary chance ×${(1 + 0.35 * t).toFixed(2)} · Gold & XP ×${(1 + 0.5 * t).toFixed(1)}`;
    const cost = gambleCost();
    $('gamble').innerHTML = `<div class="gh">Gamble — ${cost.toLocaleString()} gold per item (you have ${h.gold.toLocaleString()})</div>` + ['weapon', 'helm', 'chest', 'gloves', 'boots', 'amulet', 'ring'].map(s => `<button class="gbtn" data-g="${s}" ${h.gold < cost ? 'disabled' : ''}>${SLOT_LABEL[s]}</button>`).join('') + (lastGamble ? `<div class="glast">Got: <span style="color:${RARITIES[lastGamble.rarity].color}">${esc(lastGamble.name)}</span></div>` : '');
  }
  function bindPact() {
    $('pact').addEventListener('click', e => {
      const pc = e.target.closest('.pcard'); if (pc) { pactSel = pc.dataset.p; SFX.click(); renderPact(); return; }
      const tb = e.target.closest('.tbtn'); if (tb && !tb.disabled) { tierSel = +tb.dataset.t; SFX.click(); renderPact(); return; }
      const gb = e.target.closest('.gbtn'); if (gb && !gb.disabled) { lastGamble = gamble(gb.dataset.g); renderPact(); return; }
    });
    $('descend').onclick = () => { $('pact').style.display = 'none'; descend(pactSel, tierSel); };
    $('stay').onclick = () => { $('pact').style.display = 'none'; G.dialog = null; };
  }
  // ---------------- title ----------------
  function showTitle() {
    const s = loadGame(); $('title').style.display = 'flex';
    if (/iPhone|iPad|iPod/.test(navigator.userAgent) && navigator.standalone === false) $('ios-hint').style.display = 'block';
    $('btn-continue').style.display = s ? 'block' : 'none';
    if (s) $('btn-continue').textContent = `Continue — Level ${s.level} Ashguard, Floor ${s.floor} (${TIERS[s.tier]})`;
  }
  function bindTitle(start) {
    $('btn-continue').onclick = () => { SFX.init(); const s = loadGame(); $('title').style.display = 'none'; start(s); };
    $('btn-new').onclick = () => { if (hasSave() && !confirm('Start a new hero? Your saved hero will be overwritten.')) return; SFX.init(); $('title').style.display = 'none'; start(null); };
  }
  return { tooltipHTML, showTip, hideTip, refresh, toggleInv, bindInv, openPact, bindPact, showTitle, bindTitle, get tipFor() { return tipFor; }, set tipFor(v) { tipFor = v; } };
})();
