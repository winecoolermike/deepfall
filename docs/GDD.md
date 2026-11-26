# DEEPFALL — Game Design Doc (v3)

*A loot-heavy action RPG in the Diablo tradition, grounded in Wyatt Cheng's (ex-Diablo III lead) teachings. Citations like [Loot system short] refer to entries in `../knowledge_base.md`, which has the timestamped links. Prototype: `prototype/index.html`.*

## 1. Pitch
You are an **Ashguard**, a fire-sworn warrior who goes down into the Deepfall, a pit under a dead city where every floor is darker, meaner, and richer than the one above. You click, you cleave, monsters burst, and loot sprays across the floor in rarity colors. Then you hit the stairs and decide **how greedy to be on the next floor**.

## 2. Hook: "Every staircase is a wager"
Most Diablo clones copy the kill-loot loop and bury the reward knobs (Magic Find, difficulty) in menus. Deepfall makes the reward knob the **one big decision you make between floors**:

- **Descent Pacts.** At each staircase you pick one Pact for the next floor. Each Pact pays out a *different kind* of reward and costs you something you can see:
  - *Pact of Embers*: legendary chance ×2.5, but every elite pack gains an extra affix and the floor gets one extra elite pack.
  - *Pact of Avarice*: gold ×3, but monsters have +40% life.
  - *Pact of the Horde*: 1.6× monster density and ×2 XP.
  - *No Pact*: the safe option.
  
  This follows Cheng's own fixes for "cursed" Magic Find: offer a choice **between reward types**, and make the trade-off **one significant, visible decision** instead of an invisible stat players stop noticing [Magic Find short @01:41, @02:15]. It's also Dave the Diver's "player-controlled risk-reward" [Dave the Diver spotlight @06:49].
- **Difficulty tiers are a progression ladder, not a stat** (Normal → Hard → Expert → Master → Torment I–IV). You unlock the next tier by killing a boss on your current one. Higher tiers raise legendary chance, gold, and XP. That's Cheng's "make MF a strict progression mechanic" fix [Magic Find short @01:41], and his "player-set difficulty" fix for grind [Why games feel grindy @03:22].
- **Legendaries rewrite skills.** Every legendary power changes *how a skill plays* (Whirlwind spits seeking fire tornadoes, Leap leaves a burning trail and refunds itself on hits). It never just adds +X%. Cheng: every upgrade needs "a clear and unique property" [Sci-Fi Vampire Survivors lessons @06:42].

## 3. Target emotions (named precisely, per Cheng's 8-kinds-of-fun habit)
| Moment | Kind of fun | Word we design for |
|---|---|---|
| Combat | **Sensation** ("how a game feels can be the whole game" [Beat Saber one-word short @01:06]) | *crunchy* |
| Legendary beam drops | **Discovery / anticipation** | *jackpot* |
| Pact choice at stairs | **Challenge** (self-chosen) | *greedy* |
| Long session | **Submission** ("filling bars with low mental effort" [Vampire Survivors one-word short @01:00]) | *one more floor* |
| Boss | **Challenge**, but a power fantasy that is "secretly easier than it feels" [How hard should your game be short @00:33] | *near-loss, then triumph* |

Difficulty target, from Cheng on Diablo specifically: "always beatable with time and the right build" [How hard should your game be short @00:00].

## 4. Core loop
**Kill → Loot → Equip → Push deeper.**
- *Inner loop (5–20 s):* pull a pack, hit, kill bursts, loot spray, pick up, compare (the tooltip shows the damage and toughness change).
- *Middle loop (2–4 min):* clear a floor, find elites and the Hoard Imp, reach the stairs, then pick a Pact, gamble gold, and go down.
- *Outer loop (session):* boss every 3rd floor. Beating it unlocks the next tier, which brings better loot, which lets you push deeper. A closed, self-contained loop [Cyberpunk DLC formula @09:03].
- **First 2 minutes are tuned for dopamine:** the spawn room has a pack in arm's reach, the Hoard Imp is guaranteed on floor 1, levels come every ~30 s early, and the **first legendary is predetermined** to drop within the first 18–30 item rolls (Cheng's predetermination technique for avoiding a specific worst case [Four ways to control randomness @06:40]).

## 5. Class & skills: the Ashguard
Resource: **Ember** (0–100). Cleave generates it; spenders burn it.
| Key | Skill | Behavior | Cost / CD | Unlock |
|---|---|---|---|---|
| LMB | **Cleave** | Instant 150° arc, 150% weapon damage, knockback. Generates 8 Ember (+2 per extra target). | Weapon speed | L1 |
| RMB | **Firebrand** | Fire bolt that explodes (radius 70) for 210%. | 20 Ember | L1 |
| 1 | **Leap** | Jump to the cursor. Landing slam hits radius 110 for 250% and knocks back. | CD 7 s | L2 |
| 2 (hold) | **Whirlwind** | Spin while moving, hitting everything around you for 70% every 0.15 s. | 22 Ember/s | L3 |
| 3 | **War Cry** | +30% damage for 6 s, +40 Ember, heal 15%. | CD 18 s | L4 |
| 4 | **Meteor** | 0.55 s fall (the shadow telegraphs it), radius 120, 650% plus burning ground. | 40 Ember, CD 8 s | L5 |
| Q | Potion | Heal 45% over 0.5 s. | CD 12 s | — |

**No anticipation frames on player attacks:** damage and the swing arc happen on the frame of the click. The character "pops" straight into the swing pose (Cheng's D3 barbarian lesson: cutting ~180 ms of wind-up "makes all the difference") [Responsive game feel short @01:30].

## 6. Item system
- **Slots (8):** Weapon, Helm, Chest, Gloves, Boots, Amulet, Ring ×2. **Bag:** 40.
- **Rarities (cascading roll, rarest first)** [Loot system short @01:56]:
  | Rarity | Color | Affixes | Extra |
  |---|---|---|---|
  | Common | white | 0 | base stats only |
  | Magic | blue | 1–2 | ×1.1 base |
  | Rare | yellow | 3–4 | ×1.2 base, rare-name, small yellow beam |
  | Legendary | orange | 4 + **power** | ×1.35 base, tall orange beam, its own sound, screen ping |
- **Affixes (11):** Strength (+1% damage each), Vitality (+8 life each), Crit Chance, Crit Damage, Attack Speed, Armor, Life per Hit, Life Regen, Movement Speed (boots), Cooldown Reduction, +% Skill Damage (per skill), +% Damage to Elites. Slot restrictions keep each slot's identity.
- **Legendary powers (8), build-changing:**
  1. **Maelstrom Edge** (weapon): Whirlwind spawns seeking fire tornadoes.
  2. **Crown of Echoes** (helm): Cleave releases a forward shockwave (150%).
  3. **Warlord's Oath** (chest): War Cry unleashes a fire nova, and each kill during War Cry extends it 0.5 s.
  4. **Gauntlets of the Pyre** (gloves): slain enemies have a 35% chance to explode for 60% of their max life (chain reactions).
  5. **Cinderstride Greaves** (boots): Leap leaves a burning trail, and each enemy hit cuts Leap's cooldown by 1 s.
  6. **Heart of the Fallen Star** (amulet): Meteor calls 3 extra meteors.
  7. **Ring of the Splintered Sun** (ring): Firebrand splits into 3, and each explosion cuts Meteor's cooldown by 0.5 s.
  8. **Stormcaller Signet** (ring): crits call chain lightning that arcs to 3 enemies for 80%.
- **Legendary pool is a marble bag:** you see every power once before any duplicate. That's "randomness with a memory" [Marble bag deep dive @00:00], [Control randomness short @00:33].
- **Comparison tooltips** show the % change in Damage and Toughness vs. what's equipped (for rings, vs. the weaker ring), plus line-by-line affixes. This fixes Cheng's "no awareness" problem by putting the consequence where the eyes are [Magic Find short @00:00], [Sci-Fi Vampire Survivors lessons @12:51].
- **Gold sinks:** sell (Shift/Ctrl-click) and **gamble** at the stairs (a random item for a chosen slot).
- **No Magic Find stat.** Deliberately replaced by Pacts and Tiers (see §2).

## 7. Enemies, elites, boss
- **Archetypes with distinct silhouettes:** Ghoul (fast hunched melee swarm), Bone Archer (thin, kites, drawn-bow wind-up line), Cultist (robed caster, slow dodgeable fireball), Brute (big, red slam circle telegraph, resists knockback). Every enemy attack has a visible wind-up, so "every death [is] fair" [How hard should your game be short @00:00].
- **Elite packs mirror loot rarity** (blue champions ×3, yellow rare + minions), Diablo's own convention [Set Monster short @00:00]. **Affixes (6):** Fast, Molten (fire trail + death bomb), Frozen (delayed frost orbs), Vortex (pull), Plagued (poison pools), Fortified (shield, no knockback). The affixes are rolled per pack so you can't pre-plan a route through them [Set Monster short @02:10].
- **Hoard Imp:** a fleeing treasure creature that drops gold when hit, loot-fountains when killed (rare+ guaranteed), and escapes after 18 s. That's a "surprise" fix for grind [Why games feel grindy @09:30].
- **Boss (every 3rd floor): Vorgath, the Cinder King.** Telegraphed Slam, Charge line, rotating Flame Nova with **one safe gap that moves** (it removes the static "stand here" solution, like Gruul's random slams [Gruul musical-chairs short @00:34]), and Summon Ghouls. At 50% he goes faster and leaves fire pools. At 20% he enrages (soft enrage, like Gruul's, so dragging the fight out isn't a strategy [Gruul musical-chairs short @02:35]). Loot: 10 rolls + 2 guaranteed legendaries, so the boss is always worth fighting (Buru got skipped because its loot was weak [Buru short @01:24]).

## 8. Progression & difficulty
- **Monster level** = floor + 2×tier. Item level = monster level.
- **Tiers:** HP ×1.55^t, damage ×1.3^t, legendary chance ×(1 + 0.35t), gold and XP ×(1 + 0.5t). Tier t+1 unlocks on a tier-t boss kill.
- **Character level:** XP needed = 90 × 1.33^(L−1). Each level gives +3 Strength and +14 life. Skills unlock at L1–5, so the toolkit is complete in ~5 minutes.
- **Near-loss rig:** below 25% life, incoming damage is ×0.65 and health-globe chance is ×3. The player feels "barely survived" without dying unfairly [How hard should your game be short @00:33].
- **Death:** respawn at the floor entrance and lose 5% of gold. Never lose items.

## 9. Formulas
- **Armor:** mitigation = A / (A + K), with **K = 30 × attacker level**. Derived with Cheng's 4-step method [Armor formula Pt 2 short @01:09]: (1) target 30% mitigation at an on-level full set; (2) pretty per-slot armor per item level: chest 4, helm 3, gloves 3, boots 3; (3) sum = 13/level; (4) K = 13 × 0.7/0.3 ≈ 30. K uses the *attacker's* level (WoW's rule), so mitigation doesn't decay as you level [Armor formula Pt 2 short @01:45]. **Toughness** = Life × (A+K)/K, linear in armor, which is Cheng's "survivability is directly proportional to your armor" view [Simple Math / Armor Pt 1 short @02:13].
- **Damage:** weaponRoll × (1 + Str/100) × skill% × (1 + skillBonus% + elite%) × (WarCry 1.3) × (crit ? 1 + CritDmg : 1). Base crit 5% / +50%.
- **Monster scaling:** HP × 1.2^(mlvl−1), damage × 1.17^(mlvl−1). **Item scaling:** weapon damage × 1.2^(ilvl−1), so gear keeps pace with monsters. Primary stats grow linearly, so the "numbers going up" feeling stays [Vampire Survivors one-word short @00:27].
- **Loot roll (per item roll), cascading:** Legendary first (normal 0.6%, champion 4%, rare elite 8%, imp 6%) × tier × pact + **progressive bad-luck protection** (+0.02 percentage points per roll since the last legendary; hard guarantee at 350 rolls) [Four ways to control randomness @04:28, @05:36]. On a miss: Rare (normal 6%, elite 30%), then Magic (30% / 50%), else Common. Players feel the legendary rate, so it's the number that stays fixed even when other tables change [Loot system short @01:56].
- **Drops per kill:** normal 35% chance of 1 item roll, 40% gold, 6% health globe; champion 2 rolls; rare elite 4; imp 10 (min rare); boss 10 + 2 legendaries.

## 10. Game feel spec
- **Hit-stop** 25 ms on hit, 55 ms on crit, 90 ms on elite kill (rate-limited during Whirlwind). **White hit-flash** 80 ms. **Knockback** impulses scaled by skill. **Damage numbers** (crits big and yellow). **Death bursts:** gibs, sparks, blood decals that persist on the floor.
- **Camera shake = salt:** vertical only, ≤0.1 s, used only for slams, meteors, crits, and boss hits [Camera shake @02:13, @05:38].
- **Audio-first rewards:** distinct sounds for gold, rare, and legendary; legendary gets a choir chord plus a beam you can see from across the room [Sci-Fi Vampire Survivors lessons @12:51]. Rarity is also shown by **beam height and label shape**, not color alone (accessibility [Sci-Fi Vampire Survivors lessons @11:40]).
- **Moody lighting:** dark ambient light, a warm light around the player, flickering torches, and fire that lights the walls. Cheap programmatic juice suited to a programmer-artist [Sci-Fi Vampire Survivors lessons @04:29], [Game company with beginners @03:17].

## 11. Principle → feature table
| Cheng principle | Source (KB) | Deepfall feature |
|---|---|---|
| Cascading rarity rolls, rarest tier first | [Loot system short @01:56] | Legendary rolled first, fixed rate |
| Magic Find is cursed (no awareness, acclimation, paralysis) | [Magic Find short @00:00–02:15] | No MF stat. Descent Pacts + tiers instead |
| Choice between reward types / single significant decision | [Magic Find short @01:41] | Pact of Embers / Avarice / Horde |
| Random ≠ fair; progressive probability; pity | [Four ways to control randomness @04:28] | Legendary bad-luck protection + 350-roll guarantee |
| Predetermination avoids a specific worst case | [Four ways to control randomness @06:40] | First legendary within 18–30 rolls |
| Marble bag = randomness with memory | [Marble bag deep dive @00:00] | Legendary power pool without replacement |
| Armor A/(A+K); 4-step K; attacker level | [Simple Math / Armor Pt 1 short @02:13], [Armor formula Pt 2 short @01:09] | K = 30 × attacker level; Toughness stat |
| Cut ~180 ms anticipation | [Responsive game feel short @01:30] | Instant swing/damage on the click frame |
| Camera shake is salt, vertical, ≤0.1 s | [Camera shake @05:38] | Vertical-only short shake on big events |
| Layered feedback (Dave harpoon 10 details) | [Slow-motion game feel short @00:00] | Flash + hit-stop + knockback + numbers + sound + decal |
| Feedback where the eyes are + loud sound | [Sci-Fi Vampire Survivors lessons @12:51] | Comparison deltas in the tooltip; beams; low-HP vignette |
| Don't rely on color alone | [Sci-Fi Vampire Survivors lessons @11:40] | Beam height/shape + label style per rarity |
| Every upgrade needs a clear, unique property | [Sci-Fi Vampire Survivors lessons @06:42] | Legendaries change skill behavior |
| Remove the static solution | [Gruul musical-chairs short @00:34] | Boss nova's moving safe gap; random elite affixes |
| Soft enrage | [Gruul musical-chairs short @02:35] | Boss enrage at 20% |
| Rewards must justify optional content | [Buru short @01:24] | Boss 2 guaranteed legendaries; Imp fountain |
| Monster rarity mirrors loot rarity | [Set Monster short @00:00] | Blue champions / yellow rares |
| Grind = attention on the future; fixes: player-set difficulty, surprises | [Why games feel grindy @00:34, @03:22, @09:30] | Tier ladder, Hoard Imp, constant drops |
| Diablo: always beatable with time and build; secretly easier | [How hard should your game be short @00:00, @00:33] | Near-loss damage rig; no item loss on death |
| Inner/outer loops that combo | [Vampire Survivors one-word short @00:27] | Floor → boss → tier → better loot |
| Plan discovery *and* reminders for systems | [Cyberpunk DLC formula @06:53] | Pact dialog every staircase; tier shown on the HUD |
| First playable fast; tissue test | [Game Jam tips 1-5 @06:25], [Tissue test short @00:00] | Prototype first; next step is fresh-eyes testers |

## 12. Scope (prototype vs. full)
**Prototype has:** 1 class, 6 skills, 8 slots, 11 affixes, 8 legendaries, 4 monster types, 6 elite affixes, Hoard Imp, boss every 3rd floor, Pacts, tiers, gambling, save/continue.
**Later (not in prototype):** second class, sets, a stash, crafting/enchanting, more biomes, more bosses, a hand-made art pass, controller support.

## 13. Risks
- Procedural art can't match Diablo's hand-painted look. It's the biggest gap for a Diablo veteran (see the Higgsfield notes in the report).
- Balance is from simulation plus bot play only. It needs a tissue test with real players.
- The pact numbers are guesses. Pact of Embers may dominate if elites aren't scary enough.
