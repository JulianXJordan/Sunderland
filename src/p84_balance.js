// ---------- balance pass: data-driven tuning from the headless combat simulator (bal/sim.js, bal/REPORT.md) ----------
// Every change is a table below plus a thin wrapper applied at load time. Nothing here touches saved data:
// it only changes numbers that are recomputed every session (stats, enemy strength, prices, chapter levels).
const BAL = {
  // 1. Melee stamina. Every melee swing cost a flat 5 stamina and locked regeneration for 0.6 s, longer than the swing
  //    itself for every weapon but the hammer, so holding attack meant zero regen. Fast weapons (dagger 0.3 s, fists 0.28 s,
  //    claws 0.24 s) burned 17-21 stamina/s and stalled within ~5 s; sim: Rogue/Trickster won 21-29% of ordinary fights.
  //    Cost now follows swing time (5 per 0.6 s), and regen pauses only briefly after a swing.
  swingCostPerSec: 5 / 0.6, swingCostMin: 1.6, swingCostMax: 6.5, swingLock: 0.25,
  // 2. Enemy damage vs hero level. Hero attack grows ~23x from Lv 1 to 30 and defence soaks 77% at Lv 30, while monster
  //    damage only grows with level linearly; sim: an ordinary fight cost 36% hp at Lv 1 and 4% at Lv 30, and a Lv 50
  //    colossus died in 19 s without landing a hit. Monster damage now climbs with the hero's level past Lv 8.
  foeAtk: (L) => { L = Math.min(30, L); return 1 + 0.07 * Math.max(0, L - 8) + 0.05 * Math.max(0, L - 15); },
  //    ...and monster health a little too, so late fights are not over before a monster gets to swing (TTK fell to ~17 s).
  foeHp: (L) => 1 + 0.035 * Math.max(0, Math.min(30, L) - 12),
  // 3. Chapter Heralds. hlv = 7 + 6*chapter outruns the level cap from chapter 4 (Herald Lv 42 at ch 5, Lv 99 by ch 20).
  //    Chapters 1-3 are unchanged; after the cap the Herald (and its lair) gains a level every third chapter, to 36 (sim: a Lv 30 hero won <40% against Herald Lv 44+).
  hlv: (c) => (c <= 3 ? 7 + 6 * c : Math.min(36, 30 + Math.round((c - 4) / 3))),
  // 4. Shadow armour. Armour of quality 3+ rolls crit instead of attack for shadow and ranged classes; at Lv 30 that is
  //    ~+2% damage per piece against ~+8% for everyone else, which ranged classes make up for by kiting but the
  //    dagger-wielding shadow classes cannot (Rogue Lv 30 attack 193 vs Duelist 453 with the same stat weights).
  //    Shadow armour now carries attack as well (at this share of the normal roll) on top of its crit.
  shadowArmorAtk: 0.75,
  // 5. Light-armoured melee. Classes whose archetype tops out below plate (shadow, support, arcane, divine...) but fight
  //    with a melee weapon stand in the same place as a Knight with a fraction of the armour; sim survivability
  //    Rogue 0.14, Trickster 0.12, Bard 0.32, Spellblade 0.45 of the median. They take less damage while holding a melee weapon.
  lightMeleeTaken: 0.7,
  // 6. Shadow evasion: the skirmisher archetype has no defensive tool at all; a share of blows simply miss them.
  shadowEvade: 0.2,
  // 7. Colossi stood a flat 20 levels above the hero: unwinnable at Lv 5 (3% of fights won) and a 17 s, no-damage kill
  //    at Lv 25-30 (the hero out-scales a fixed gap). The gap now grows with the hero, and colossi carry more health.
  colGap: (L) => Math.round(8 + L * 0.4), colHp: 1.6,
  // 8. First dungeons sat at hero Lv + 2-3 with a floor of Lv 3: a Lv 1-4 hero won 66% of rooms. One level less below Lv 5.
  dgEarly: 5,
  // 9. Progression. A hero hit the level cap after ~1 hour of fighting (Lv 18 after ~25 min) while the story asks for
  //    Lv 13/19/25 over its first three chapters and runs 28. Experience from monsters now tapers with the hero's level (~5x slower to the cap);
  //    quest and other rewards are untouched.
  xpRate: (L) => 1 / (1 + 0.2 * (L - 1)),
  // 10. Gold. Coin drops grow linearly with level while most prices (potions 15-25g, pets, mounts, crew, fees) are flat:
  //    ~27k coin/h at Lv 20 against a 15g potion, and even a Lv 1 hero earned ~4k/h (a potion every ~15 s of play).
  //    Coin from monsters is cut overall and tapers with level (item sales, quests, bounties untouched).
  goldRate: (L) => 0.4 / (1 + 0.06 * (L - 1)),
  // 11. What is left per class after the systemic fixes above (sim overall score vs the median of all 35, after 1-10):
  //     Trickster 0.60, Bard 0.61, Rogue 0.69, Monk 0.74 (all fast-weapon melee with 1 vitality weight) and
  //     Knight/Spellblade/Bouncer 0.80 below; Barbarian 1.22, Reaver 1.17 and Dragoon/Warrior (dps 1.4-1.5x median) above.
  //     hp / atk multipliers on the class's derived stats (hero and companions of that class alike).
  // 12. Herald strength per calamity. The 28 Heralds share one stat formula but their phase kits differ wildly: sim
  //     difficulty (health bars spent x time x failure, vs the median Herald) ran from 0.33 (pyre) to 2.5 (voidweed).
  //     Each Herald's health and damage (and the health of its field objects: cores, fruiting bodies...) are scaled by (difficulty)^-0.3 over four passes of the sim, kept within 0.4-1.6
  //     (brass and mycel need the most: brass's engine cores make it invulnerable and mycel's fruiting bodies heal it,
  //     which raw stats only partly offset).
  herald: { ash: 1.25, blight: 0.75, blood: 1.34, bog: 0.87, brass: 0.41, deep: 0.99, drought: 0.93, drown: 1.6, dust: 0.88, echo: 1.45, feathers: 1.25, foundry: 1.31, frost: 1.52, gilded: 0.57,
    glassfrost: 1.01, glassstorm: 1.05, hollow: 1.03, mycel: 0.64, pyre: 1.58, quake: 0.84, rust: 0.84, sonic: 1.23, starfall: 1.32, sunder: 1.42, tick: 0.92, veins: 0.72, velvet: 0.89, voidweed: 0.65 },
  // 13. Skill shapes. Damage per cast per second of base cooldown (in units of the caster's attack), before tuning:
  //     median damage shape 0.15; meteor 0.07, vortex 0.09, leap 0.09, zone 0.09, totem 0.08, drain 0.10 trail it
  //     (strike 0.60 and bolt 0.55 lead, but they are the martial/ranged bread and butter and the class table covers it).
  //     The laggards' base power goes up; kits are rebuilt from their seed on load, so existing heroes get it too.
  shapePw: { meteor: 1.4, vortex: 1.35, leap: 1.3, zone: 1.25, totem: 1.3, drain: 1.25 },
  cls: {
    Trickster: { hp: 1.6, atk: 1.15 }, Bard: { hp: 1.75, atk: 1.15 }, Rogue: { hp: 1.5, atk: 1.12 }, Monk: { hp: 1.5 },
    Knight: { hp: 1.1, atk: 1.05 }, Spellblade: { hp: 1.15 }, Bouncer: { hp: 1.35 },
    Barbarian: { atk: 0.9 }, Reaver: { atk: 0.93 }, Dragoon: { atk: 0.9 }, Warrior: { atk: 0.95 },
  },
};
{ // 1. melee stamina
  const ms = meleeSwing;
  meleeSwing = function (P, w, fr, bash) {
    if (bash || P !== G.P) return ms(P, w, fr, bash);
    const s0 = P.stam, cost = clamp(w.cd * BAL.swingCostPerSec, BAL.swingCostMin, BAL.swingCostMax);
    if (s0 < Math.min(4, cost)) { P.atkCd = 0.4; return; }
    P.stam = Math.max(s0, 5); ms(P, w, fr, bash);
    if (P.stam < Math.max(s0, 5)) { P.stam = s0 - cost; P.stamLock = Math.min(P.stamLock, BAL.swingLock); }
    else P.stam = s0;
  };
}
{ // 2. enemy damage follows the hero's level
  const me = makeEnemy;
  makeEnemy = function (fam, level, o) {
    o = o || {};
    const e = me(fam, level, o), pl = G.P && G.P.ch ? G.P.ch.level : level;
    e.atk *= BAL.foeAtk(pl);
    let hm = BAL.foeHp(pl) * (o.colossal ? BAL.colHp : 1);
    if (((o.boss && fam && fam.id === 'boss') || (fam && fam.id === 'bobj' && G.encPack && G.encPack.story)) && G.chapterInfo && G.chapterInfo.cal) { const k = BAL.herald[G.chapterInfo.cal.id] || 1; hm *= k; e.atk *= k; } // 12
    e.maxHp *= hm; e.hp = e.maxHp;
    e.xp = Math.max(1, Math.round(e.xp * BAL.xpRate(pl))); // 9: monster experience tapers with the hero's level
    return e;
  };
}
{ // 3. chapter Herald levels
  const gc = genChapter;
  genChapter = function (seed, chapter, race, cls, origin) { const c = gc(seed, chapter, race, cls, origin); if (c) c.hlv = BAL.hlv(chapter); return c; };
}
{ // 4. shadow armour carries attack too
  const ga = genArmor;
  genArmor = function (rng, level, slot, bonus, cls) {
    const it = ga(rng, level, slot, bonus, cls);
    if (cls && cls.arch === 'shadow' && it.q >= 3 && !it.atk) {
      const t = it.t, w = SLOT_W[slot], pw = (1 + level * 0.85) * w * (1 + it.q * 0.13) * (0.75 + t * 0.2);
      it.atk = +(pw * 0.25 * (it.q - 2) * BAL.shadowArmorAtk).toFixed(1);
    }
    return it;
  };
}
{ // 5 + 6. light-armoured melee guard, shadow evasion (hero and companions alike)
  const lightMelee = (ch) => { if (!ch || !ch.cls) return false; const am = ARCH_MAT[ch.cls.arch]; const w = WPN[wtype(ch)]; return am && am[1] < 3 && w && w.kind === 'melee'; };
  const hu = hurt;
  hurt = function (t, dmg, src, o) {
    const ch = t && (t === G.P || t.kind === 'ally') ? t.ch : null;
    if (ch && src && src.team === 'e' && !t.dead && !t.down && !(t === G.P && t.inv > 0)) {
      if (ch.cls.arch === 'shadow' && Math.random() < BAL.shadowEvade) { fxText(t, 'EVADE', '#c8b8ff'); return 0; }
      if (lightMelee(ch)) dmg *= BAL.lightMeleeTaken;
    }
    return hu(t, dmg, src, o);
  };
}
{ // 7. colossus level gap grows with the hero
  const sp = specialPack;
  specialPack = function (p, rng) {
    const r = sp(p, rng);
    if (p && p.enc === 'colossus') { const pl = G.P && G.P.ch ? G.P.ch.level : 1, lv = clamp(pl + BAL.colGap(pl), 1, 99); if (p.label) p.label = p.label.replace('Lv ' + p.level, 'Lv ' + lv); p.level = lv; }
    return r;
  };
}
{ // 8. the first dungeons sit one level closer
  const dl = dgLevel;
  dgLevel = function (d) { const v = dl(d), pl = G.P && G.P.ch ? G.P.ch.level : 1; return pl < BAL.dgEarly ? Math.max(2, v - 1) : v; };
}
{ // 10. coin from monsters tapers with level
  const sd = spawnDrop;
  spawnDrop = function (kind, x, z, o) {
    if (kind === 'gold' && o && o.amt > 0 && G.P && G.P.ch) o = Object.assign({}, o, { amt: Math.max(1, Math.round(o.amt * BAL.goldRate(G.P.ch.level))) });
    return sd(kind, x, z, o);
  };
}
{ // 11. per-class residuals
  const ds = deriveStats;
  deriveStats = function (ch) {
    const d = ds(ch), t = ch && ch.cls && BAL.cls[ch.cls.n];
    if (t) { if (t.hp) d.maxHp = Math.round(d.maxHp * t.hp); if (t.atk) d.atk *= t.atk; }
    return d;
  };
}
{ // 13. under-tuned skill shapes
  for (const k in BAL.shapePw) if (SHAPES[k]) SHAPES[k].pw = +(SHAPES[k].pw * BAL.shapePw[k]).toFixed(3);
}
