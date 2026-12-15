// ---------- p82: twelve new skill shapes — meteors, impaling spikes, vortices, chain hooks, shadow flurries, war totems, radiant lances, flash-freeze, warcries, orbiting blades, arrow storms and leap strikes ----------
Object.assign(SHAPES, {
  meteor: { n: list('Meteor Rain,Starfall,Skyfire,Comet Storm,Heavenfall'), cd: 14, pw: 1.5, d: 'three burning stones called down on the place you aim, each crushing and scorching what stands beneath' },
  spikes: { n: list('Impale,Spine Line,Earthspear,Thornrush,Skewer Row'), cd: 9, pw: 1.8, d: 'a line of spikes that erupts from the ground ahead of you, skewering and stunning every foe it crosses' },
  vortex: { n: list('Vortex,Maelstrom Eye,Gravity Well,Whirlpool,Singularity'), cd: 14, pw: 1, d: 'a spinning well that drags foes into its heart, grinds them, then bursts' },
  hook: { n: list('Chain Hook,Grapple,Drag Down,Harpoon,Reel In'), cd: 8, pw: 1.4, d: 'a chain hurled at the foe before you that drags it to your feet, stunned' },
  flurry: { n: list('Shadow Flurry,Thousand Cuts,Phantom Rush,Blade Waltz,Ghost Steps'), cd: 12, pw: 0.8, d: 'you vanish and strike from foe to foe in a blur of steps, then return' },
  totem: { n: list('War Totem,Spirit Post,Ancestor Pole,Rally Stone,Effigy'), cd: 18, pw: 0.6, d: 'a totem planted in the earth that pulses: it heals your allies and wounds the foes around it' },
  lance: { n: list('Radiant Lance,Sunbeam,Piercing Ray,Light Spear,Judgement'), cd: 8, pw: 2.2, d: 'a lance of light that pierces every foe in a long line and leaves them exposed' },
  shatter: { n: list('Shatter,Flash Freeze,Rime Burst,Glass Prison,Deep Chill'), cd: 13, pw: 1.6, d: 'freezes every foe around you solid, then shatters them a moment later' },
  warcry: { n: list('Warcry,Battle Shout,Roar of Kings,Rallying Bellow,Howl'), cd: 18, pw: 1, d: 'a shout that shields and strengthens your allies and makes nearby foes falter in fear' },
  blades: { n: list('Blade Dance,Whirling Steel,Orbiting Edges,Spectral Blades,Razor Halo'), cd: 16, pw: 0.45, d: 'spectral blades that circle you for a while, cutting anything that comes close' },
  rain: { n: list('Arrow Storm,Hailfall,Barrage Field,Iron Rain,Deluge'), cd: 13, pw: 0.4, d: 'a storm of missiles falling on the place you aim, wounding and slowing all beneath' },
  leap: { n: list('Leap Strike,Skyfall,Bounding Smash,Heroic Leap,Pounce Crash'), cd: 10, pw: 2.0, d: 'you leap to the place you aim and crash down, hurling foes away from the impact' },
});
Object.assign(SHAPE_ANIM, { meteor: 'cast', spikes: 'slam', vortex: 'cast', hook: 'shoot', flurry: 'melee', totem: 'slam', lance: 'shoot', shatter: 'cast', warcry: 'cast', blades: 'whirl', rain: 'shoot', leap: 'slam' });
['meteor', 'spikes', 'vortex', 'hook', 'flurry', 'totem', 'lance', 'shatter', 'blades', 'rain', 'leap'].forEach((s) => DMG_SHAPES.add(s));
const XSK = ['meteor', 'spikes', 'vortex', 'hook', 'flurry', 'totem', 'lance', 'shatter', 'warcry', 'blades', 'rain', 'leap'];
// which archetypes reach for them
const XSK_W = {
  martial: { leap: 2, hook: 1.5, warcry: 1.5, spikes: 1, blades: 1 }, tank: { warcry: 2.5, spikes: 2, leap: 1.5, hook: 1.5, shatter: 1 },
  ranged: { rain: 3, lance: 1.5, hook: 1, leap: 0.5 }, arcane: { meteor: 3, vortex: 2, shatter: 2, lance: 1.5, blades: 1 },
  divine: { lance: 3, totem: 2, warcry: 1, meteor: 0.5 }, shadow: { flurry: 3, hook: 2, blades: 2, vortex: 1 },
  nature: { totem: 3, spikes: 2.5, vortex: 1.5, rain: 1 }, support: { warcry: 3, totem: 2.5, rain: 1, lance: 1 },
};
{
  const gs = genSkill;
  genSkill = function (rng, race, cls, used, slot) {
    const sk = gs(rng, race, cls, used, slot);
    if (slot === 0 || !cls || !sk) return sk;
    const r = new RNG(sk.seed + 8191), w = XSK_W[cls.arch];
    if (w && r.chance(slot === 4 ? 0.3 : 0.24)) {
      const shape = weighted(r, w);
      if (used && used.shapes && used.shapes.has(shape)) return sk;
      if (used && used.shapes) used.shapes.add(shape);
      reshapeSkill(sk, cls, shape, r);
    }
    return sk;
  };
}
// ----- helpers -----
const xsTile = (el, d) => (EL_TILE[el] === undefined ? d : EL_TILE[el]);
const xsB = (t, v) => (t.boss ? v * 0.4 : v);
const xsNear = (c, x, z, r) => foesOf(c).filter((t) => alive(t) && Math.hypot(t.pos.x - x, t.pos.z - z) < r + (t.r || 0));
const xsWide = (sk) => (sk.mods && sk.mods.includes('wide') ? 1.3 : 1);
const xsTier = (sk) => 1 + ((sk.tier || 1) - 1) * 0.2;
function xsMesh(geo, col, op) { const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ color: col, transparent: op !== undefined && op < 1, opacity: op === undefined ? 1 : op })); G.fxGroup.add(m); return m; }
function xsDrop(m) { if (!m) return; if (m.parent) m.parent.remove(m); try { m.material.dispose(); } catch (e) {} }
function xsPos(c) { return { x: c.pos.x, y: c.pos.y, z: c.pos.z }; }
function xsAimDir(c, aim) { if (aim) { const dx = aim.x - c.pos.x, dz = aim.z - c.pos.z, d = Math.hypot(dx, dz); if (d > 0.5) return [dx / d, dz / d]; } return fwdOf(c.yaw); }
function xsClamp(e) { try { clampEnt(e); } catch (e2) {} e.pos.y = groundY(e.pos.x, e.pos.z); }
function xsShake(c, k) { if (c === G.P || (c.team === 'e' && G.P)) G.shake = Math.max(G.shake || 0, k); }
const XS_CAST = {
  meteor(c, sk, dir, aim) {
    const p = aimPoint(c, aim, 12), col = elHex(sk.el), R = 3.2 * xsWide(sk);
    runeCircle(p.x, p.z, 6 * xsWide(sk), col, 1.6);
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * TAU + Math.random(), d = i ? 2.6 : 0, x = p.x + Math.cos(a) * d, z = p.z + Math.sin(a) * d, gy = groundY(x, z);
      fxRing({ x, y: gy, z }, R, col, 0.7 + i * 0.25);
      let m = null; try { m = xsMesh(GEO.dod, col); m.scale.set(1.3, 1.3, 1.3); } catch (e) { m = null; }
      dvAdd({ life: 0.7 + i * 0.25, end() {
        xsDrop(m); if (c.dead || c.down) return;
        fxSprite({ x, y: gy + 1.4, z }, xsTile(sk.el, 0), col, 7, 0.6); fxBurst({ x, y: gy + 0.6, z }, col, 14, 9); fxRing({ x, y: gy, z }, R, col, 0.45); sfx('boom'); xsShake(c, 0.35);
        for (const t of xsNear(c, x, z, R)) { const dx = t.pos.x - x, dz = t.pos.z - z, dd = Math.hypot(dx, dz) || 1; dealHit(c, t, sk.power * 0.8 * xsTier(sk), sk, dx / dd, dz / dd); addDot(t, c, (c.atk || 10) * 0.12 * sk.power, 3, sk.el); knock(t, dx / dd, dz / dd, t.boss ? 1.5 : 5); }
      }, tick(dt, o) { if (!m) return; const k = Math.min(1, o.t / o.life); m.position.set(x - 6 * (1 - k), gy + 18 * (1 - k) + 0.5, z - 4 * (1 - k)); m.rotation.set(o.t * 5, o.t * 3, 0); if (Math.random() < 0.5) fxBurst({ x: m.position.x, y: m.position.y + 0.6, z: m.position.z }, col, 1, 1.5); } });
    }
    sfx('cast'); return true;
  },
  spikes(c, sk, dir, aim) {
    const [fx, fz] = xsAimDir(c, aim), col = elHex(sk.el), hit = new Set(), n = 8, w = 1.6 * xsWide(sk), ox = c.pos.x, oz = c.pos.z;
    for (let i = 1; i <= n; i++) G.timers.push({ t: i * 0.07, fn: () => {
      if (c.dead || c.down) return;
      const x = ox + fx * i * 1.9, z = oz + fz * i * 1.9, gy = groundY(x, z);
      const sp = []; try { for (let k = 0; k < 3; k++) { const m = xsMesh(GEO.cone4, col); m.position.set(x + (Math.random() - 0.5) * 1.2, gy, z + (Math.random() - 0.5) * 1.2); m.rotation.set((Math.random() - 0.5) * 0.5, Math.random() * 3, (Math.random() - 0.5) * 0.5); sp.push(m); } } catch (e) {}
      dvAdd({ life: 0.9, end() { for (const m of sp) xsDrop(m); }, tick(dt, o) { const u = o.t < 0.12 ? o.t / 0.12 : Math.max(0, 1 - (o.t - 0.5) / 0.4); for (const m of sp) m.scale.set(0.5, 2.6 * u + 0.01, 0.5); for (const m of sp) m.position.y = groundY(m.position.x, m.position.z) + 1.3 * u - 0.2; } });
      fxBurst({ x, y: gy + 0.3, z }, col, 4, 4); if (i % 2) sfx('hit');
      for (const t of xsNear(c, x, z, w)) { if (hit.has(t)) continue; hit.add(t); dealHit(c, t, sk.power * xsTier(sk), sk, fx, fz); t.buffs.stun = Math.max(t.buffs.stun || 0, xsB(t, 0.9)); fxText(t, 'IMPALED', '#ffb060'); }
    } });
    xsShake(c, 0.2); return true;
  },
  vortex(c, sk, dir, aim) {
    const p = aimPoint(c, aim, 10), col = elHex(sk.el), R = 8 * xsWide(sk), gy = groundY(p.x, p.z);
    runeCircle(p.x, p.z, R * 0.7, col, 3.6);
    const ring = []; try { for (let i = 0; i < 3; i++) { const m = xsMesh(GEO.disc, col, 0.25); m.rotation.x = -Math.PI / 2; m.position.set(p.x, gy + 0.2 + i * 0.25, p.z); m.scale.set(R * (0.9 - i * 0.25), R * (0.9 - i * 0.25), 1); ring.push(m); } } catch (e) {}
    dvAdd({ life: 3.5, cd: 0, end() {
      for (const m of ring) xsDrop(m); if (c.dead || c.down) return;
      fxSprite({ x: p.x, y: gy + 1.5, z: p.z }, xsTile(sk.el, 9), col, 8, 0.6); fxRing({ x: p.x, y: gy, z: p.z }, 4.5, col, 0.5); sfx('boom'); xsShake(c, 0.3);
      for (const t of xsNear(c, p.x, p.z, 4.5)) dealHit(c, t, sk.power * 1.3 * xsTier(sk), sk, 0, 0);
    }, tick(dt, o) {
      ring.forEach((m, i) => { m.rotation.z += dt * (2 + i * 1.5); });
      for (const t of xsNear(c, p.x, p.z, R)) { if (t.boss) continue; const dx = p.x - t.pos.x, dz = p.z - t.pos.z, d = Math.hypot(dx, dz); if (d > 1) { const k = 6 * dt; t.pos.x += (dx / d) * k - (dz / d) * k * 0.5; t.pos.z += (dz / d) * k + (dx / d) * k * 0.5; } }
      o.cd -= dt; if (o.cd > 0) return; o.cd = 0.5;
      for (let i = 0; i < 3; i++) { const a = Math.random() * TAU, r = Math.random() * R * 0.7; fxSprite({ x: p.x + Math.cos(a) * r, y: gy + 0.8, z: p.z + Math.sin(a) * r }, xsTile(sk.el, 9), col, 2, 0.4); }
      for (const t of xsNear(c, p.x, p.z, R * 0.6)) dealHit(c, t, sk.power * 0.22 * xsTier(sk), sk, 0, 0);
    } });
    sfx('cast'); return true;
  },
  hook(c, sk, dir, aim) {
    const [fx, fz] = xsAimDir(c, aim); let best = null, bd = 17;
    for (const t of foesOf(c)) { if (!alive(t)) continue; const dx = t.pos.x - c.pos.x, dz = t.pos.z - c.pos.z, d = Math.hypot(dx, dz); if (d < bd && ((dx * fx + dz * fz) / (d || 1) > 0.55 || c !== G.P)) { bd = d; best = t; } }
    const col = elHex(sk.el);
    if (!best) { const e = { x: c.pos.x + fx * 14, y: c.pos.y + 1.2, z: c.pos.z + fz * 14 }; fxBeam(center(c), e, 0x8a8a90); if (c === G.P) toast('The chain finds nothing to bite.'); return true; }
    const t = best, sx = t.pos.x, sz = t.pos.z, d0 = Math.hypot(sx - c.pos.x, sz - c.pos.z), pull = !t.boss && !t.colossal;
    fxBurst(center(t), col, 8, 5); sfx('hit');
    dealHit(c, t, sk.power * xsTier(sk), sk, -(sx - c.pos.x) / (d0 || 1), -(sz - c.pos.z) / (d0 || 1));
    t.buffs.stun = Math.max(t.buffs.stun || 0, xsB(t, 1.1)); if (!pull) t.buffs.expose = Math.max(t.buffs.expose || 0, 5);
    dvAdd({ life: 0.32, tick(dt, o) {
      if (!alive(t)) { o.t = o.life; return; }
      if (pull) { const k = Math.min(1, o.t / o.life), [ax, az] = [c.pos.x + (sx - c.pos.x) / (d0 || 1) * 1.8, c.pos.z + (sz - c.pos.z) / (d0 || 1) * 1.8]; t.pos.x = sx + (ax - sx) * k; t.pos.z = sz + (az - sz) * k; xsClamp(t); }
      fxBeam({ x: c.pos.x, y: c.pos.y + (c.h || 2) * 0.6, z: c.pos.z }, center(t), 0x9a9aa4);
    } });
    fxText(t, pull ? 'HOOKED' : 'SNARED', '#d8d8e0'); return true;
  },
  flurry(c, sk) {
    const col = elHex(sk.el), home = xsPos(c), n = 4 + Math.min(3, (sk.tier || 1) - 1), tg = foesOf(c).filter((t) => alive(t) && Math.hypot(t.pos.x - c.pos.x, t.pos.z - c.pos.z) < 13 * xsWide(sk)).sort((a, b) => Math.hypot(a.pos.x - c.pos.x, a.pos.z - c.pos.z) - Math.hypot(b.pos.x - c.pos.x, b.pos.z - c.pos.z)).slice(0, n);
    if (!tg.length) { if (c === G.P) toast('No foe close enough.'); return true; }
    fxSprite(center(c), EL_TILE.shadow, col, 3, 0.4);
    if (c === G.P) c.inv = Math.max(c.inv || 0, 0.2 + tg.length * 0.16);
    tg.forEach((t, i) => G.timers.push({ t: 0.05 + i * 0.16, fn: () => {
      if (c.dead || c.down || !alive(t)) return;
      const a = Math.random() * TAU; fxBurst(center(c), col, 5, 3);
      c.pos.x = t.pos.x + Math.cos(a) * (t.r + 0.9); c.pos.z = t.pos.z + Math.sin(a) * (t.r + 0.9); xsClamp(c);
      try { faceTo(c, t.pos.x - c.pos.x, t.pos.z - c.pos.z, 1); } catch (e) {}
      const dx = t.pos.x - c.pos.x, dz = t.pos.z - c.pos.z, d = Math.hypot(dx, dz) || 1;
      dealHit(c, t, sk.power * xsTier(sk), sk, dx / d, dz / d); fxSprite(center(t), EL_TILE.steel, col, 2.4, 0.3);
      if (c.m) try { quickSwing(c.m, 'melee'); } catch (e) {}
    } }));
    G.timers.push({ t: 0.1 + tg.length * 0.16, fn: () => { if (c.dead || c.down) return; fxBurst(center(c), col, 6, 3); c.pos.x = home.x; c.pos.z = home.z; xsClamp(c); fxSprite(center(c), EL_TILE.shadow, col, 3, 0.4); } });
    sfx('cast'); return true;
  },
  totem(c, sk, dir, aim) {
    const p = aimPoint(c, aim, 4), col = elHex(sk.el), gy = groundY(p.x, p.z), R = 8 * xsWide(sk), life = 10 + ((sk.tier || 1) - 1) * 2;
    let parts = []; try { const pole = xsMesh(GEO.cyl8, 0x6a4a30); pole.scale.set(0.35, 3, 0.35); pole.position.set(p.x, gy + 1.5, p.z); const top = xsMesh(GEO.ico, col); top.scale.set(0.8, 0.8, 0.8); top.position.set(p.x, gy + 3.3, p.z); const cap = xsMesh(GEO.cone4, 0x3a2a20); cap.scale.set(0.9, 0.5, 0.9); cap.position.set(p.x, gy + 2.7, p.z); const wl = xsMesh(GEO.box, col); wl.scale.set(2.2, 0.2, 0.1); wl.position.set(p.x, gy + 2.3, p.z); parts = [pole, top, cap, wl]; } catch (e) {}
    fxBurst({ x: p.x, y: gy + 1, z: p.z }, col, 12, 6); sfx('boom');
    dvAdd({ life, cd: 0.3, end() { for (const m of parts) xsDrop(m); fxBurst({ x: p.x, y: gy + 2, z: p.z }, col, 10, 5); }, tick(dt, o) {
      if (parts[1]) { parts[1].rotation.y += dt * 2; parts[1].position.y = gy + 3.3 + Math.sin(o.t * 3) * 0.15; }
      o.cd -= dt; if (o.cd > 0) return; o.cd = 1;
      fxRing({ x: p.x, y: gy, z: p.z }, R, col, 0.5);
      for (const f of friendsOf(c)) if (alive(f) && Math.hypot(f.pos.x - p.x, f.pos.z - p.z) < R) heal(f, ((c.atk || 10) * 0.22 * sk.power + f.maxHp * 0.015) * xsTier(sk));
      for (const t of xsNear(c, p.x, p.z, R)) { dealHit(c, t, sk.power * 0.5 * xsTier(sk), sk, 0, 0); fxBeam({ x: p.x, y: gy + 3.3, z: p.z }, center(t), col); }
    } });
    return true;
  },
  lance(c, sk, dir, aim) {
    const [fx, fz] = xsAimDir(c, aim), col = elHex(sk.el), L = 24, w = 1.3 * xsWide(sk), a = { x: c.pos.x + fx * 0.8, y: c.pos.y + (c.h || 2) * 0.6, z: c.pos.z + fz * 0.8 }, b = { x: a.x + fx * L, y: a.y, z: a.z + fz * L };
    let m = null; try { m = xsMesh(GEO.box, col, 0.85); m.scale.set(0.5 * w, 0.5 * w, L); m.position.set((a.x + b.x) / 2, a.y, (a.z + b.z) / 2); m.lookAt(b.x, b.y, b.z); } catch (e) { m = null; }
    dvAdd({ life: 0.45, end() { xsDrop(m); }, tick(dt, o) { if (m) { const k = 1 - o.t / o.life; m.scale.x = m.scale.y = 0.5 * w * k + 0.02; m.material.opacity = 0.85 * k; } } });
    fxSprite(a, xsTile(sk.el, 6), col, 4, 0.4); fxSprite(b, xsTile(sk.el, 6), col, 3, 0.4);
    for (const t of foesOf(c)) {
      if (!alive(t)) continue;
      const vx = t.pos.x - a.x, vz = t.pos.z - a.z, u = vx * fx + vz * fz; if (u < -0.5 || u > L) continue;
      const px = vx - fx * u, pz = vz - fz * u; if (Math.hypot(px, pz) > w + (t.r || 0)) continue;
      dealHit(c, t, sk.power * xsTier(sk), sk, fx, fz); t.buffs.expose = Math.max(t.buffs.expose || 0, xsB(t, 6)); fxText(t, 'EXPOSED', '#ffe08a');
    }
    sfx('cast'); xsShake(c, 0.12); return true;
  },
  shatter(c, sk) {
    const col = elHex(sk.el), R = 7 * xsWide(sk), frozen = xsNear(c, c.pos.x, c.pos.z, R);
    fxRing(c.pos, R, col, 0.5); fxRing(c.pos, R * 0.6, 0xe8f8ff, 0.4); runeCircle(c.pos.x, c.pos.z, R, col, 1.6);
    const ice = [];
    for (const t of frozen) {
      t.buffs.stun = Math.max(t.buffs.stun || 0, xsB(t, 1.7)); t.buffs.slow = Math.max(t.buffs.slow || 0, 4); fxText(t, 'FROZEN', '#c8f0ff');
      try { const m = xsMesh(GEO.ico, 0xcfeeff, 0.45); m.scale.set((t.r || 0.8) * 2.6, (t.h || 2) * 1.1, (t.r || 0.8) * 2.6); m.position.set(t.pos.x, t.pos.y + (t.h || 2) * 0.45, t.pos.z); ice.push(m); } catch (e) {}
    }
    G.timers.push({ t: 1.6, fn: () => {
      for (const m of ice) { fxBurst(m.position, 0xe8f8ff, 10, 7); xsDrop(m); }
      if (c.dead || c.down) return; sfx('boom'); xsShake(c, 0.25);
      for (const t of frozen) if (alive(t)) { dealHit(c, t, sk.power * xsTier(sk), sk, 0, 0); fxSprite(center(t), EL_TILE.frost, 0xe8f8ff, 3, 0.5); }
    } });
    sfx('cast'); return true;
  },
  warcry(c, sk) {
    const col = elHex(sk.el), R = 15 * xsWide(sk), dur = 8 + ((sk.tier || 1) - 1) * 2;
    for (let i = 0; i < 3; i++) G.timers.push({ t: i * 0.12, fn: () => fxRing(c.pos, 3 + i * 4, col, 0.45) });
    fxSprite(center(c), xsTile(sk.el, 11), col, 5, 0.5);
    for (const f of friendsOf(c)) if (alive(f) && Math.hypot(f.pos.x - c.pos.x, f.pos.z - c.pos.z) < R) { const B = f.buffs; B.shield = Math.max(B.shield || 0, f.maxHp * 0.16 * xsTier(sk)); B.might = Math.max(B.might || 0, dur); fxText(f, 'RALLIED', '#ffd070'); }
    for (const t of xsNear(c, c.pos.x, c.pos.z, 10 * xsWide(sk))) { t.buffs.weak = Math.max(t.buffs.weak || 0, xsB(t, 6)); t.buffs.stun = Math.max(t.buffs.stun || 0, xsB(t, 0.6)); fxText(t, 'COWED', '#c8a0ff'); }
    sfx('level'); xsShake(c, 0.2); if (c === G.P) toast('Your warcry rings across the field.'); return true;
  },
  blades(c, sk) {
    const col = elHex(sk.el), n = 4 + Math.min(2, (sk.tier || 1) - 1), R = 2.6 * xsWide(sk), life = 8, bl = [];
    try { for (let i = 0; i < n; i++) { const m = xsMesh(GEO.box, col, 0.9); m.scale.set(0.12, 0.05, 1.3); bl.push(m); } } catch (e) {}
    const cd = new Map();
    dvAdd({ life, end() { for (const m of bl) xsDrop(m); }, tick(dt, o) {
      if (c.dead || c.down) { o.t = o.life; return; }
      const y = c.pos.y + (c.h || 2) * 0.5;
      bl.forEach((m, i) => { const a = o.t * 4 + (i / n) * TAU; m.position.set(c.pos.x + Math.cos(a) * R, y + Math.sin(o.t * 3 + i) * 0.2, c.pos.z + Math.sin(a) * R); m.rotation.set(0, -a, 0.3); });
      for (const t of xsNear(c, c.pos.x, c.pos.z, R + 0.8)) { if ((cd.get(t) || 0) > o.t) continue; cd.set(t, o.t + 0.45); const dx = t.pos.x - c.pos.x, dz = t.pos.z - c.pos.z, d = Math.hypot(dx, dz) || 1; dealHit(c, t, sk.power * xsTier(sk), sk, dx / d, dz / d); }
    } });
    sfx('cast'); return true;
  },
  rain(c, sk, dir, aim) {
    const p = aimPoint(c, aim, 12), col = elHex(sk.el), R = 5 * xsWide(sk), gy = groundY(p.x, p.z);
    runeCircle(p.x, p.z, R, col, 4.2); fxRing({ x: p.x, y: gy, z: p.z }, R, col, 0.6);
    dvAdd({ life: 4, cd: 0.2, vis: 0, tick(dt, o) {
      o.vis -= dt; if (o.vis <= 0) { o.vis = 0.06; const a = Math.random() * TAU, r = Math.sqrt(Math.random()) * R, x = p.x + Math.cos(a) * r, z = p.z + Math.sin(a) * r, y = groundY(x, z); fxBeam({ x: x + 0.6, y: y + 4.5, z: z + 0.3 }, { x, y, z }, col); if (Math.random() < 0.3) fxBurst({ x, y: y + 0.2, z }, col, 2, 2); }
      o.cd -= dt; if (o.cd > 0) return; o.cd = 0.5;
      for (const t of xsNear(c, p.x, p.z, R)) { dealHit(c, t, sk.power * xsTier(sk), sk, 0, 0); t.buffs.slow = Math.max(t.buffs.slow || 0, 1.2); }
    } });
    sfx('cast'); return true;
  },
  leap(c, sk, dir, aim) {
    const col = elHex(sk.el), from = xsPos(c); let to = aimPoint(c, aim, 9);
    const dd = Math.hypot(to.x - from.x, to.z - from.z); if (dd > 13) { to = { x: from.x + (to.x - from.x) / dd * 13, z: from.z + (to.z - from.z) / dd * 13 }; }
    if (c === G.P) c.inv = Math.max(c.inv || 0, 0.6);
    fxBurst({ x: from.x, y: from.y + 0.3, z: from.z }, col, 10, 5); sfx('cast');
    dvAdd({ life: 0.45, end() {
      if (c.dead || c.down) return;
      c.pos.x = to.x; c.pos.z = to.z; xsClamp(c);
      const R = 4.5 * xsWide(sk); fxRing(c.pos, R, col, 0.5); fxSprite({ x: c.pos.x, y: c.pos.y + 1, z: c.pos.z }, xsTile(sk.el, 4), col, 6, 0.5); fxBurst({ x: c.pos.x, y: c.pos.y + 0.4, z: c.pos.z }, col, 16, 8); sfx('boom'); xsShake(c, 0.45);
      for (const t of xsNear(c, c.pos.x, c.pos.z, R)) { const dx = t.pos.x - c.pos.x, dz = t.pos.z - c.pos.z, d = Math.hypot(dx, dz) || 1; dealHit(c, t, sk.power * xsTier(sk), sk, dx / d, dz / d); knock(t, dx / d, dz / d, t.boss ? 2 : 10); t.buffs.stun = Math.max(t.buffs.stun || 0, xsB(t, 0.6)); }
    }, tick(dt, o) { if (c.dead || c.down) return; const k = Math.min(1, o.t / o.life); c.pos.x = from.x + (to.x - from.x) * k; c.pos.z = from.z + (to.z - from.z) * k; if (Math.random() < 0.5) fxBurst({ x: c.pos.x, y: c.pos.y + 1 + Math.sin(k * Math.PI) * 3, z: c.pos.z }, col, 1, 1); } });
    return true;
  },
};
Object.assign(NEW_CAST, XS_CAST);
// allies weigh range for the new shapes before falling back to their usual routine
{
  const un = useNewSkill;
  const RANGE = { leap: 12, flurry: 11, hook: 15, spikes: 13, blades: 5, warcry: 9, shatter: 6.5, totem: 14, lance: 20, meteor: 22, vortex: 18, rain: 20 };
  useNewSkill = function (a, sk, i) {
    if (!XS_CAST[sk.shape]) return un(a, sk, i);
    const t = pickTarget(a); if (!t) return false;
    const d = Math.hypot(t.pos.x - a.pos.x, t.pos.z - a.pos.z);
    if (d > (RANGE[sk.shape] || 18)) return false;
    if (sk.shape === 'warcry' && a.buffs.might > 0) return false;
    a.cds[i] = sk.cd; faceTo(a, t.pos.x - a.pos.x, t.pos.z - a.pos.z, 1);
    quickSwing(a.m, SHAPE_ANIM[sk.shape] || 'cast');
    castSkill(a, sk, dir3({ x: a.pos.x, y: a.pos.y + a.h * 0.7, z: a.pos.z }, t), { x: t.pos.x, z: t.pos.z });
    return true;
  };
}
