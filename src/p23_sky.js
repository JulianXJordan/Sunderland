// ---------- day and night, and weather ----------
const DAY_LEN = 840; // seconds for a full day
const WX_BY = {
  forest: { clear: 3, rain: 2, storm: 1, fog: 3 }, plains: { clear: 4, rain: 2, storm: 1.4, fog: 2 }, desert: { clear: 7, fog: 1.2 }, tundra: { snow: 4, clear: 3, fog: 1 },
  swamp: { rain: 3, fog: 3, clear: 2, storm: 0.8 }, ash: { clear: 3, fog: 2, storm: 1 }, high: { clear: 3, storm: 2, rain: 2, snow: 1 },
};
const WX_N = { clear: 'Clear', rain: 'Rain', storm: 'Thunderstorm', snow: 'Snowfall', fog: 'Thick fog' };
const WX_FOG = { clear: [26, 150], rain: [20, 125], storm: [16, 105], snow: [18, 115], fog: [5, 60] };
const WX_GLOOM = { clear: 0, rain: 0.35, storm: 0.55, snow: 0.2, fog: 0.25 };
function underground() { return G.inArena && G.encBiome && BIOMES[G.encBiome] && BIOMES[G.encBiome].dg; }
function sunHeight() { return Math.sin(((G.tod || 0) - 0.25) * TAU); }
function dayK() { return underground() ? 1 : sstep(-0.14, 0.2, sunHeight()); }
function duskK() { const s = sunHeight(); return underground() ? 0 : (1 - sstep(0, 0.4, Math.abs(s))) * sstep(-0.25, 0, s); }
function clockText() {
  const h = Math.floor((G.tod || 0) * 24), m = Math.floor(((G.tod || 0) * 24 - h) * 6) * 10;
  const part = h < 5 ? 'Night' : h < 8 ? 'Dawn' : h < 18 ? 'Day' : h < 21 ? 'Dusk' : 'Night';
  return part + ' ' + String(h).padStart(2, '0') + ':' + String(m).padStart(2, '0') + (G.wx && G.wx.type !== 'clear' ? ' • ' + WX_N[G.wx.type] : '');
}
function gradeSky(c) {
  const d = dayK(), k = duskK(), g = underground() ? 0 : (G.wx ? G.wx.cur * WX_GLOOM[G.wx.type] : 0), fl = G.flashT > 0 ? G.flashT * 2.5 : 0;
  const f = (rgb, warm) => {
    let r = rgb[0], gg = rgb[1], b = rgb[2];
    const l = (r + gg + b) / 3;
    r = lerp(r, l, 0.5) * 0.74; gg = lerp(gg, l, 0.42) * 0.8; b = lerp(b, l, 0.45) * 0.8; // drained, sickly light
    r = lerp(r, l * 0.62, g); gg = lerp(gg, l * 0.66, g); b = lerp(b, l * 0.72, g);
    r = lerp(r, 1.0, k * warm); gg = lerp(gg, 0.5, k * warm); b = lerp(b, 0.26, k * warm);
    r = lerp(r * 0.06, r, d); gg = lerp(gg * 0.08, gg, d); b = lerp(b * 0.2 + 0.015, b, d);
    return [r + fl, gg + fl, b + fl];
  };
  return { top: f(c.top, 0.12), bot: f(c.bot, 0.5), fog: f(c.fog, 0.4) };
}
function pickWeather() {
  const bk = BB(G.inArena ? G.encBiome || 'plains' : biomeAt(G.P.pos.x, G.P.pos.z));
  const type = weighted(new RNG(Date.now() & 0xfffffff), WX_BY[bk] || WX_BY.plains);
  G.wx = { type, t: 90 + Math.random() * 160, cur: G.wx ? 0 : 1, bolt: 5 };
  if (type !== 'clear' && G.state === 'explore') toast(type === 'rain' ? 'Rain begins to fall.' : type === 'storm' ? 'A storm rolls in.' : type === 'snow' ? 'Snow drifts down.' : 'Fog closes in.');
}
function tickDayWeather(dt) {
  if (!G.P || !G.sunDir) return;
  G.tod = ((G.tod === undefined ? 0.3 : G.tod) + dt / DAY_LEN) % 1;
  if (!G.wx) pickWeather();
  const w = G.wx;
  w.t -= dt; if (w.t <= 0) pickWeather();
  w.cur = Math.min(1, w.cur + dt * 0.12);
  const ug = underground(), d = dayK(), s = sunHeight();
  // the sun (or the moon) crosses the sky
  const a = ((G.tod || 0) - 0.25) * TAU, up = s >= -0.05;
  const el = Math.max(0.2, Math.abs(s)), hx = Math.cos(a) * (up ? 1 : -1);
  if (ug) G.sunDir.set(0.55, 0.78, 0.38); else G.sunDir.set(hx * 0.85, el, 0.35);
  normV(G.sunDir);
  const gloom = ug ? 0 : w.cur * WX_GLOOM[w.type];
  G.flashT = Math.max(0, (G.flashT || 0) - dt);
  const fl = G.flashT > 0 ? 1.2 : 0;
  G.sun.intensity = lerp(0.22, 1.15, d) * (1 - gloom * 0.7) + fl;
  G.hemi.intensity = lerp(0.24, 0.78, d) * (1 - gloom * 0.25) + fl * 0.6;
  if (G.sun.color && G.sun.color.setRGB) { const k = duskK(); G.sun.color.setRGB(lerp(0.5, 0.92, d), lerp(0.64, lerp(0.9, 0.56, k), d), lerp(0.95, lerp(0.8, 0.34, k), d)); }
  // fog distance follows the weather
  const F = G.scene.fog, tg = ug ? WX_FOG.clear : WX_FOG[w.type], nk = lerp(0.8, 1, d);
  if (F) { F.near = lerp(F.near === undefined ? 40 : F.near, lerp(26, tg[0], w.cur) * nk, Math.min(1, dt * 0.8)); F.far = lerp(F.far === undefined ? 190 : F.far, lerp(150, tg[1], w.cur) * nk, Math.min(1, dt * 0.8)); }
  // falling weather replaces the biome's drifting motes
  G.wxT = (G.wxT || 0) - dt;
  if (G.wxT <= 0) {
    G.wxT = 0.25;
    const bk = G.inArena ? G.encBiome : G.curBiome;
    const base = bk && BIOMES[bk] ? BIOMES[bk].amb : 'motes';
    setAmbient(ug || w.cur < 0.3 ? base : w.type === 'rain' || w.type === 'storm' ? 'rain' : w.type === 'snow' ? 'snow' : base);
    applySky();
  }
  if (!ug && w.type === 'storm' && w.cur > 0.6) {
    w.bolt -= dt;
    if (w.bolt <= 0) { w.bolt = 4 + Math.random() * 9; G.flashT = 0.22; G.timers.push({ t: 0.5 + Math.random() * 1.2, fn: () => sfx('boom') }); }
  }
}
