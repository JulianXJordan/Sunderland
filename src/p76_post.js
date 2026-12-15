// ---------- screen effects: glow around bright light, and resolution that adapts to the device ----------
// the frame is drawn as before; its pixels are copied, the brightest parts blurred, and that glow added back on top
const PPX = { on: false, sz: [0, 0], tex: null, rt: [], cam: null, scene: null, quad: null, mats: {}, fail: 0 };
function ppShader(frag, uni) {
  return new THREE.ShaderMaterial({ uniforms: uni, depthTest: false, depthWrite: false,
    vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }', fragmentShader: frag });
}
function ppInit() {
  if (PPX.cam) return true;
  if (typeof THREE.ShaderMaterial !== 'function' || typeof THREE.WebGLRenderTarget !== 'function' || !G.renderer || !G.renderer.copyFramebufferToTexture) return false;
  PPX.cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); PPX.scene = new THREE.Scene();
  PPX.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), null); PPX.quad.frustumCulled = false; PPX.scene.add(PPX.quad);
  PPX.mats.bright = ppShader('uniform sampler2D tS; uniform float th; varying vec2 vUv; void main(){ vec3 c = texture2D(tS, vUv).rgb; float l = max(c.r, max(c.g, c.b)); float k = smoothstep(th, th + 0.22, l); float sat = l - min(c.r, min(c.g, c.b)); gl_FragColor = vec4(c * k * (0.7 + sat * 0.8), 1.0); }', { tS: { value: null }, th: { value: 0.8 } });
  PPX.mats.blur = ppShader('uniform sampler2D tS; uniform vec2 dir; varying vec2 vUv; void main(){ vec3 c = texture2D(tS, vUv).rgb * 0.2270270; c += (texture2D(tS, vUv + dir * 1.3846153).rgb + texture2D(tS, vUv - dir * 1.3846153).rgb) * 0.3162162; c += (texture2D(tS, vUv + dir * 3.2307692).rgb + texture2D(tS, vUv - dir * 3.2307692).rgb) * 0.0702702; gl_FragColor = vec4(c, 1.0); }', { tS: { value: null }, dir: { value: new THREE.Vector2() } });
  PPX.mats.add = ppShader('uniform sampler2D tS; uniform sampler2D tA; uniform sampler2D tB; uniform float k; uniform float night; uniform float vig; varying vec2 vUv; void main(){ vec3 c = texture2D(tS, vUv).rgb; vec3 b = texture2D(tA, vUv).rgb * 0.7 + texture2D(tB, vUv).rgb * 0.9; c += b * k; float l = dot(c, vec3(0.299, 0.587, 0.114)); c = mix(vec3(l), c, 1.08 - night * 0.12); c += vec3(0.035, 0.018, -0.02) * smoothstep(0.35, 0.95, l) * (1.0 - night); c += vec3(-0.012, 0.004, 0.03) * (1.0 - smoothstep(0.0, 0.35, l)); c += vec3(-0.01, 0.0, 0.03) * night * (1.0 - smoothstep(0.0, 0.6, l)); c = (c - 0.5) * 1.06 + 0.5; vec2 q = vUv - 0.5; c *= 1.0 - vig * pow(length(q) * 1.3, 2.4); gl_FragColor = vec4(clamp(c, 0.0, 1.0), 1.0); }', { tS: { value: null }, tA: { value: null }, tB: { value: null }, k: { value: 0.6 }, night: { value: 0 }, vig: { value: 0.32 } });
  PPX.mats.add.blending = THREE.NoBlending;
  return true;
}
function ppRT(w, h) { const rt = new THREE.WebGLRenderTarget(Math.max(1, w), Math.max(1, h), { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter, format: THREE.RGBAFormat, depthBuffer: false, stencilBuffer: false }); rt.texture.generateMipmaps = false; return rt; }
function ppSize(w, h) {
  if (PPX.sz[0] === w && PPX.sz[1] === h && PPX.tex) return;
  PPX.sz = [w, h];
  if (PPX.tex) PPX.tex.dispose(); for (const r of PPX.rt) r.dispose();
  PPX.tex = new THREE.DataTexture(null, w, h, THREE.RGBFormat); PPX.tex.minFilter = PPX.tex.magFilter = THREE.LinearFilter; PPX.tex.generateMipmaps = false; PPX.tex.needsUpdate = true;
  const hq = G.gfx >= 2, d1 = hq ? 2 : 4, d2 = hq ? 6 : 8;
  PPX.rt = [ppRT(w / d1 | 0, h / d1 | 0), ppRT(w / d1 | 0, h / d1 | 0), ppRT(w / d2 | 0, h / d2 | 0), ppRT(w / d2 | 0, h / d2 | 0)];
}
function ppPass(mat, target) { const r = G.renderer; PPX.quad.material = mat; r.setRenderTarget(target); r.render(PPX.scene, PPX.cam); }
function ppBloom() {
  const r = G.renderer, v = new THREE.Vector2(); r.getDrawingBufferSize(v);
  const w = v.x | 0, h = v.y | 0; if (w < 8 || h < 8) return;
  ppSize(w, h);
  r.copyFramebufferToTexture(new THREE.Vector2(0, 0), PPX.tex);
  const [a, b, c, d] = PPX.rt, M = PPX.mats, ac = r.autoClear;
  M.bright.uniforms.tS.value = PPX.tex; M.bright.uniforms.th.value = G.state === 'combat' ? 0.78 : 0.83; ppPass(M.bright, a);
  M.blur.uniforms.tS.value = a.texture; M.blur.uniforms.dir.value.set(1 / a.width, 0); ppPass(M.blur, b);
  M.blur.uniforms.tS.value = b.texture; M.blur.uniforms.dir.value.set(0, 1 / a.height); ppPass(M.blur, a);
  M.blur.uniforms.tS.value = a.texture; M.blur.uniforms.dir.value.set(1.6 / c.width, 0); ppPass(M.blur, c);
  M.blur.uniforms.tS.value = c.texture; M.blur.uniforms.dir.value.set(0, 1.6 / c.height); ppPass(M.blur, d);
  r.autoClear = false;
  M.add.uniforms.tS.value = PPX.tex; M.add.uniforms.tA.value = a.texture; M.add.uniforms.tB.value = d.texture; M.add.uniforms.k.value = G.gfx >= 2 ? 0.62 : 0.5; M.add.uniforms.night.value = typeof dayK === 'function' && !underground() ? 1 - dayK() : 0; M.add.uniforms.vig.value = G.state === 'combat' ? 0.36 : 0.3;
  ppPass(M.add, null);
  r.autoClear = ac;
}
function renderMain() {
  const r = G.renderer;
  r.render(G.scene, G.camera);
  if (!(G.gfx >= 1) || PPX.fail > 2 || G.noPost) return;
  try { if (ppInit()) ppBloom(); } catch (e) { PPX.fail++; try { r.setRenderTarget(null); r.autoClear = true; } catch (er) {} }
}
// resolution follows the device: sharper when frames are cheap, softer when they are not
const RES_CAP = [1, 2, 2.5];
function tickRes(dt) {
  if (!G.renderer || typeof window === 'undefined') return;
  const dpr = window.devicePixelRatio || 1, cap = Math.min(dpr, RES_CAP[G.gfx || 0]), lo = Math.min(dpr, G.gfx >= 1 ? 1 : 0.8);
  if (G._res === undefined) G._res = Math.min(cap, G.gfx >= 2 ? 2 : 1.5);
  const now = typeof performance !== 'undefined' ? performance.now() : Date.now(), rd = G._rnow ? Math.min(0.25, (now - G._rnow) / 1000) : dt; G._rnow = now;
  G._ft = G._ft === undefined ? rd : G._ft * 0.95 + rd * 0.05;
  G._resT = (G._resT || 0) + dt; if (G._resT < 2) return; G._resT = 0;
  let nr = G._res;
  if (G._ft > 1 / 40) nr = Math.max(lo, G._res - 0.25); else if (G._ft < 1 / 57) nr = Math.min(cap, G._res + 0.125);
  if (Math.abs(nr - G._res) > 0.01 || Math.abs(G.renderer.getPixelRatio() - nr) > 0.01) { G._res = nr; G.renderer.setPixelRatio(nr); if (typeof innerWidth !== 'undefined') G.renderer.setSize(innerWidth, innerHeight, false); }
}
{
  const ag = applyGfx;
  applyGfx = function () { ag(); G._res = undefined; G._resT = 0; PPX.sz = [0, 0]; };
  const tg = tickGfx;
  tickGfx = function (dt) { tg(dt); try { tickRes(dt); } catch (e) {} if (G._envT > 0) { G._envT -= dt; if (G._envT <= 0) envRefresh(); } };
}
