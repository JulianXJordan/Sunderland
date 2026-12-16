# FALLBACK HAIR for race parts (until the hair agent's styles land): a rough silhouette and colour per race sheet.
#   one generated greyscale strand atlas (the runtime tints it with the race hair colour): u 0-.5 straight, .5-.75 curly, .75-1 braid
#   cap  : the base's fitted scalp cap re-UV'd onto the atlas (no atlas hairline fade -> no brown edge across the forehead); curly styles
#          puff it out, the undercut keeps only a crest
#   cards: strips grown from scalp (or jaw, for beards) roots, combed back, falling under gravity and kept off the head/body
#   braids: crossed card pairs along a path, braid texture
# Everything is greyscale ~0.6 median so the runtime hair tint (RC_HAIRRACE) gives the sheet colour.
import numpy as np, bpy, bmesh
from scipy.spatial import cKDTree
from mathutils import Vector

def atlas(seed=3):
    """512x512 RGBA greyscale: straight strands (u<.5), curls (.5-.75), braid (.75-1); v=1 root, v=0 tip (ragged alpha at the tip)"""
    R = np.random.default_rng(seed); N = 512; img = np.zeros((N, N, 4), np.float32)
    ys = np.linspace(1, 0, N)[:, None]                                   # row 0 = top of the image = v 1 (root)
    # straight
    w = N // 2; base = 0.62 + 0.16 * R.standard_normal(w)
    base = np.convolve(base, np.ones(2) / 2, 'same'); col = np.clip(base[None, :] * (0.8 + 0.2 * ys), 0.25, 0.95)
    col *= 1 + 0.05 * np.sin(ys * 60 + R.random(w)[None, :] * 6)
    tip = 0.05 + 0.25 * R.random(w); a = (ys > tip[None, :]).astype(np.float32)
    edge = np.minimum(np.arange(w), w - 1 - np.arange(w)) / (w * 0.08); keep = R.random(w) < np.clip(edge, 0, 1); a *= keep[None, :]
    img[:, :w, 0] = img[:, :w, 1] = img[:, :w, 2] = col; img[:, :w, 3] = a
    # curly: overlapping rings
    c0, c1 = w, w + N // 4; cw = c1 - c0; cur = np.full((N, cw), 0.5, np.float32); ca = np.zeros((N, cw), np.float32)
    yy, xx = np.mgrid[0:N, 0:cw]
    for _ in range(900):
        cy, cx, r = R.uniform(0, N * 0.92), R.uniform(0, cw), R.uniform(6, 14); d = np.abs(np.hypot(yy - cy, xx - cx) - r)
        m = d < 2.2; cur[m] = 0.45 + 0.35 * R.random(); ca[m] = 1
    ca[: int(N * 0.85)] = np.maximum(ca[: int(N * 0.85)], 0.6)
    img[:, c0:c1, :3] = cur[..., None]; img[:, c0:c1, 3] = (ca > 0.5).astype(np.float32)
    # braid: chevrons
    b0 = c1; bw = N - b0; yy, xx = np.mgrid[0:N, 0:bw]; xn = (xx - bw / 2) / (bw / 2)
    ph = (yy / 18.0 + np.abs(xn) * 1.2) % 1.0; br = 0.5 + 0.3 * np.sin(ph * np.pi) - 0.15 * xn ** 2
    img[:, b0:, :3] = br[..., None]; img[:, b0:, 3] = ((np.abs(xn) < 0.92 - 0.25 * (ph < 0.15)) & (yy < N * 0.97)).astype(np.float32)
    im = bpy.data.images.new('race_hair', N, N, alpha=True); im.pixels = img[::-1].ravel().tolist(); im.pack()
    return im

def mats(im):
    """card material (alpha linked so the exporter keeps the alpha channel) and an opaque cap material on the same image"""
    out = []
    for nm, alpha in (('m_hairc_race', True), ('m_hair_race', False)):
        mt = bpy.data.materials.new(nm); mt.use_nodes = True; nt = mt.node_tree; b = nt.nodes['Principled BSDF']
        t = nt.nodes.new('ShaderNodeTexImage'); t.image = im; nt.links.new(t.outputs['Color'], b.inputs['Base Color'])
        if alpha: nt.links.new(t.outputs['Alpha'], b.inputs['Alpha'])
        b.inputs['Roughness'].default_value = 0.6; out.append(mt)
    return out

COL = {'straight': (0.02, 0.48), 'curly': (0.505, 0.745), 'braid': (0.755, 0.995)}

class Hair:
    def __init__(self, body_pts, cap_obj, G, face):
        """body_pts: posed race body (world); cap_obj: fitted scalp cap; face: dict eye, mouth, chin (world)"""
        self.B = body_pts; self.bt = cKDTree(body_pts); self.G = G; self.F = face
        self.hc = np.array([0, float(G['head'][1]), float(face['eye'][2]) + 0.02], np.float32)   # head centre (roughly)
        self.V = []; self.Fc = []; self.UV = []; self.Wh = []; self.R = np.random.default_rng(7)
    # ---- strips ----
    def path(self, root, L, comb=1.0, clear=0.012, step=0.012, drift=(0, 0, 0)):
        p = np.array(root, np.float32); out = [p.copy()]; n0 = p - self.hc; n0 /= np.linalg.norm(n0) + 1e-6
        v = np.array([n0[0] * 0.3, -comb, 0.4 * n0[2]], np.float32); v /= np.linalg.norm(v); s = 0.0
        hz = float(self.G['head'][2])
        while s < L:
            c = comb if p[2] > hz + 0.06 else (0.2 if comb >= 0 else 0.0)
            g = np.array([drift[0], -c * 0.6 + drift[1], -1.0], np.float32); g /= np.linalg.norm(g)
            v = v * 0.55 + g * 0.45; v /= np.linalg.norm(v); q = p + v * (step if p[2] > hz - 0.04 else step * 2.2)
            d, i = self.bt.query(q); cl = clear if q[2] > hz - 0.06 else clear + 0.012
            if d < cl:
                nrm = q - self.B[i]; nrm /= np.linalg.norm(nrm) + 1e-6; q = self.B[i] + nrm * cl
            dl = np.linalg.norm(q - p); v = (q - p) / (dl + 1e-6); p = q; s += dl; out.append(p.copy())
        return np.array(out)
    def strip(self, P, width, kind='straight', taper=0.6, sub=None):
        n = len(P); T = np.gradient(P, axis=0); T /= np.linalg.norm(T, axis=1, keepdims=True) + 1e-6
        O = P - self.hc; lo = O[:, 2] < 0; O[lo, 2] *= 0.3; O /= np.linalg.norm(O, axis=1, keepdims=True) + 1e-6
        S = np.cross(T, O); S /= np.linalg.norm(S, axis=1, keepdims=True) + 1e-6
        u0, u1 = COL[kind]
        if sub is None: a = self.R.uniform(u0, u1 - 0.08 * (u1 - u0) * 3); sub = (a, min(u1, a + 0.2 * (u1 - u0) + 0.04))
        k0 = len(self.V); hz = float(self.G['head'][2])
        for j in range(n):
            t = j / max(1, n - 1); w = width * (1 - (1 - taper) * t)
            self.V += [P[j] - S[j] * w / 2, P[j] + S[j] * w / 2]; self.UV += [(sub[0], 1 - t), (sub[1], 1 - t)]
            wh = float(np.clip((P[j][2] - (hz - 0.16)) / 0.14, 0, 1)); self.Wh += [wh, wh]
        for j in range(n - 1):
            a = k0 + 2 * j; self.Fc.append((a, a + 1, a + 3, a + 2))
    def braid(self, P, width=0.022):
        """two crossed cards along P (reads as a round braid from any side)"""
        T = np.gradient(P, axis=0); T /= np.linalg.norm(T, axis=1, keepdims=True) + 1e-6
        for ax in (np.array([1, 0, 0], np.float32), np.array([0, 1, 0], np.float32)):
            S = np.cross(T, ax); S /= np.linalg.norm(S, axis=1, keepdims=True) + 1e-6; n = len(P); k0 = len(self.V); hz = float(self.G['head'][2])
            for j in range(n):
                t = j / max(1, n - 1); w = width * (1 - 0.35 * t)
                self.V += [P[j] - S[j] * w / 2, P[j] + S[j] * w / 2]; self.UV += [(COL['braid'][0], 1 - t), (COL['braid'][1], 1 - t)]
                wh = float(np.clip((P[j][2] - (hz - 0.16)) / 0.14, 0, 1)); self.Wh += [wh, wh]
            for j in range(n - 1):
                a = k0 + 2 * j; self.Fc.append((a, a + 1, a + 3, a + 2))
    # ---- styles ----
    def roots(self, cap, n, front_cut=None, behind_ears=None, zmin=None):
        W = cap; m = np.ones(len(W), bool)
        if front_cut is not None: m &= W[:, 1] < front_cut
        if behind_ears is not None: m &= ~((np.abs(W[:, 0]) > 0.045) & (W[:, 1] > behind_ears))
        if zmin is not None: m &= W[:, 2] > zmin
        idx = np.nonzero(m)[0]; pick = self.R.choice(idx, size=min(n, len(idx)), replace=False); return W[pick]
    def long(self, cap, L, n=80, width=0.04, kind='straight', ear_y=None, layers=2, front=0.0):
        eye = self.F['eye']; fc = eye[1] - 0.035
        for k in range(layers):
            for r in self.roots(cap, n, front_cut=fc, behind_ears=ear_y):
                l = L * self.R.uniform(0.85, 1.05) * (0.75 if r[1] > eye[1] - 0.06 and abs(r[0]) > 0.05 else 1)
                fwd = abs(r[0]) > 0.045 and r[1] > (ear_y if ear_y is not None else eye[1] - 0.1) - 0.045 and self.R.random() < front
                P = self.path(r + (r - self.hc) / np.linalg.norm(r - self.hc) * (0.001 + 0.005 * k), l * (0.8 if fwd else 1), comb=1.0, clear=0.009 + 0.006 * k,
                              drift=(np.sign(r[0]) * 0.12, 0.35, 0) if fwd else (0, -0.15, 0))
                self.strip(P, width * self.R.uniform(0.8, 1.2), kind)
    def short(self, cap, L, n=60, width=0.035, kind='curly'):
        eye = self.F['eye']
        for r in self.roots(cap, n, front_cut=eye[1] - 0.01, zmin=eye[2] - 0.05):
            P = self.path(r + (r - self.hc) / np.linalg.norm(r - self.hc) * 0.008, L * self.R.uniform(0.7, 1.2), comb=0.6, clear=0.016)
            self.strip(P, width, kind, taper=0.9)
    def beard(self, L, n=70, width=0.035, braids=0):
        """strands rooted on the jaw, chin, cheeks and upper lip, falling onto the chest"""
        B = self.B; e, mo = self.F['eye'], self.F['mouth']
        m = (B[:, 2] < mo[2] - 0.012) & (B[:, 2] > mo[2] - 0.075) & (B[:, 1] > e[1] - 0.075) & (np.abs(B[:, 0]) < 0.065)
        m &= ~((np.abs(B[:, 0]) < 0.022) & (B[:, 2] > mo[2] - 0.012) & (B[:, 2] < mo[2] + 0.006))   # keep the lips clear
        d = np.linalg.norm((B - self.hc)[:, [0, 1]], axis=1); idx = np.nonzero(m)[0]
        if not len(idx): return
        for k in range(2):
            for r in B[self.R.choice(idx, size=min(n, len(idx)), replace=False)]:
                o = r - np.array([0, self.hc[1], r[2]], np.float32); o /= np.linalg.norm(o) + 1e-6
                P = self.path(r + o * (0.006 + 0.006 * k), L * self.R.uniform(0.6, 1.0) * (1 - 2.5 * max(0, abs(r[0]) - 0.03)), comb=-0.1, clear=0.008 + 0.006 * k, drift=(0, 0.1, 0))
                self.strip(P, width * self.R.uniform(0.8, 1.2), 'straight', taper=0.45)
        for sd in (-1, 1):   # moustache: short strands from the upper lip sweeping down past the mouth corners
            for j in range(10):
                r = np.array([sd * (0.006 + 0.0025 * j), mo[1] + 0.012 - 0.001 * j, mo[2] + 0.012], np.float32)
                P = self.path(r, 0.035 + 0.002 * j, comb=-0.1, clear=0.006, drift=(sd * 0.6, 0.1, 0)); self.strip(P, 0.012, 'straight', taper=0.4)
        for sx in ([-0.022, 0.022] if braids == 2 else [0.0] if braids == 1 else []):
            r = np.array([sx, mo[1] + 0.005, mo[2] - 0.06], np.float32); P = self.path(r, L * 1.1, comb=-0.3, clear=0.03, drift=(0, 0.25, 0)); self.braid(P, 0.024)
    def side_braids(self, cap, L, xs=(-0.06, 0.06), y=None, width=0.024):
        eye = self.F['eye']
        for sx in xs:
            c = cap[np.argmin(np.abs(cap[:, 0] - sx) * 4 + np.abs(cap[:, 1] - (eye[1] - 0.06 if y is None else y)) + np.abs(cap[:, 2] - (eye[2] + 0.02)))]
            P = self.path(c, L, comb=0.2, clear=0.02, drift=(np.sign(sx) * 0.1, 0.1, 0)); self.braid(P, width)
    def back_braid(self, cap, L, width=0.03):
        top = cap[np.argmin(cap[:, 1] - 0.3 * cap[:, 2])]   # rearmost-high point of the cap
        P = self.path(top, L, comb=0.3, clear=0.025); self.braid(P, width)
    def build(self, name, like_groups, mat):
        if not self.V: return None
        me = bpy.data.meshes.new(name); me.from_pydata([tuple(v) for v in self.V], [], self.Fc); me.update()
        uv = me.uv_layers.new(name='UVMap'); li = np.empty(len(me.loops), np.int64); me.loops.foreach_get('vertex_index', li)
        U = np.array(self.UV, np.float32)[li]; uv.data.foreach_set('uv', U.ravel())
        o = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(o)
        for n in like_groups: o.vertex_groups.new(name=n)
        Wh = np.array(self.Wh)
        for i, w in enumerate(Wh):
            if w > 0: o.vertex_groups['head'].add([i], float(w), 'REPLACE')
            if w < 1: o.vertex_groups['chest'].add([i], float(1 - w), 'REPLACE')
        for p in me.polygons: p.use_smooth = True
        me.materials.append(mat); return o

def cap_uv(o, kind='straight'):
    """scalp cap UVs: azimuth across the chosen column, height down it (opaque upper part of the strands)"""
    M = np.array(o.matrix_world, np.float32); me = o.data; Wv = K_world(o); c = Wv.mean(0)
    li = np.empty(len(me.loops), np.int64); me.loops.foreach_get('vertex_index', li); P = Wv[li] - c
    az = (np.arctan2(P[:, 0], -P[:, 1]) / (2 * np.pi) + 0.5); z = (P[:, 2] - P[:, 2].min()) / (np.ptp(P[:, 2]) + 1e-6)
    u0, u1 = COL[kind]; U = np.stack([u0 + (u1 - u0) * az, 0.55 + 0.4 * z], 1).astype(np.float32)
    me.uv_layers.active.data.foreach_set('uv', U.ravel())
def K_world(o):
    M = np.array(o.matrix_world, np.float32); a = np.empty(len(o.data.vertices) * 3, np.float32); o.data.vertices.foreach_get('co', a)
    return a.reshape(-1, 3) @ M[:3, :3].T + M[:3, 3]
def cap_delete(o, keep_fn):
    """remove cap faces whose centre fails keep_fn(world centre) (undercut)"""
    M = np.array(o.matrix_world, np.float32); bm = bmesh.new(); bm.from_mesh(o.data); bm.faces.ensure_lookup_table()
    kill = [f for f in bm.faces if not keep_fn(M[:3, :3] @ np.array(f.calc_center_median(), np.float32) + M[:3, 3])]
    bmesh.ops.delete(bm, geom=kill, context='FACES'); bm.to_mesh(o.data); bm.free(); o.data.update(); return len(kill)
def cap_puff(o, amount, seed=5):
    """curly: push the cap outward (all shape keys alike), lumpy"""
    R = np.random.default_rng(seed); W = K_world(o); c = W.mean(0); c[2] -= 0.03; nrm = W - c; nrm /= np.linalg.norm(nrm, axis=1, keepdims=True) + 1e-6
    ph = R.random(3) * 6; bump = 0.6 + 0.4 * np.sin(W[:, 0] * 90 + ph[0]) * np.sin(W[:, 1] * 80 + ph[1]) * np.sin(W[:, 2] * 85 + ph[2])
    top = np.clip((W[:, 2] - W[:, 2].min()) / (np.ptp(W[:, 2]) + 1e-6) * 1.5, 0.2, 1.0)
    D = nrm * (amount * bump * top)[:, None]; M = np.array(o.matrix_world, np.float32); Dl = D @ np.linalg.inv(M)[:3, :3].T
    for kb in o.data.shape_keys.key_blocks:
        a = np.empty(len(kb.data) * 3, np.float32); kb.data.foreach_get('co', a); kb.data.foreach_set('co', (a.reshape(-1, 3) + Dl).ravel())
    o.data.update()
def bun(top, r, like_groups, mat, kind='curly'):
    """topknot / bun: stacked spheres with UVs on the atlas (opaque, cap material)"""
    bm = bmesh.new(); uvl = bm.loops.layers.uv.new('UVMap')
    for k, (dz, rr) in enumerate(r):
        g = bmesh.ops.create_uvsphere(bm, u_segments=12, v_segments=8, radius=rr, calc_uvs=True)
        bmesh.ops.translate(bm, verts=g['verts'], vec=Vector((top[0], top[1] - 0.012 * k, top[2] + dz)))
    u0, u1 = COL[kind]
    for f in bm.faces:
        for l in f.loops: uv = l[uvl].uv; l[uvl].uv = (u0 + (u1 - u0) * uv[0], 0.55 + 0.4 * uv[1])
    me = bpy.data.meshes.new('r_x_hairknot'); bm.to_mesh(me); bm.free(); o = bpy.data.objects.new('r_x_hairknot', me); bpy.context.scene.collection.objects.link(o)
    me.materials.append(mat)
    for n in like_groups: o.vertex_groups.new(name=n)
    o.vertex_groups['head'].add(list(range(len(me.vertices))), 1.0, 'REPLACE')
    for p in me.polygons: p.use_smooth = True
    return o

def skin_cap(skin, groups_like, face, ear_pts, crest=None, lift=0.0055):
    """a smooth scalp cap cut from the race head skin above a hairline curve (front hairline high on the forehead, over the ears, down to
    the nape), lifted along the normals (edge on the skin, `lift` inside), its rim snapped onto the curve (no zigzag edge)"""
    """skin = (Q, faces, head_w, ear_idx): the posed MakeHuman body (dense scalp, race face) instead of the shipped head skin (decimated scalp)"""
    eye = face['eye']; Q, FACES, hw, ear_idx = skin; W = Q
    cy = eye[1] - 0.085; th = np.abs(np.arctan2(W[:, 0], W[:, 1] - cy))
    zl = eye[2] + np.interp(th, [0, 0.5, 1.1, 1.5, 1.9, 2.4, np.pi], [0.056, 0.05, 0.02, 0.012, 0.02, -0.02, -0.065])
    ear = np.zeros(len(W), bool); ear[ear_idx] = True
    ok = (W[:, 2] > zl) & (hw > 0.5) & ~ear
    if crest is not None: ok &= np.abs(W[:, 0]) < crest
    faces = [f for f in FACES if all(ok[i] for i in f)]
    used = sorted({i for f in faces for i in f}); ix = {v: k for k, v in enumerate(used)}
    print('[cap] faces', len(faces))
    bm = bmesh.new(); vs = [bm.verts.new(W[i]) for i in used]
    for f in faces:
        try: bm.faces.new([vs[ix[i]] for i in f])
        except ValueError: pass
    bm.normal_update(); bm.verts.ensure_lookup_table(); U = np.array(used)
    N = np.array([v.normal for v in bm.verts], np.float32); N /= np.linalg.norm(N, axis=1, keepdims=True) + 1e-6
    W = W[U]; zl = zl[U]
    c0 = np.array([0, eye[1] - 0.085, eye[2]], np.float32)
    if np.mean(np.sum(N * (W - c0), 1)) < 0: N = -N
    bnd = np.array([v.is_boundary for v in bm.verts]); used = list(range(len(U))); U = np.arange(len(U))
    # distance (in hops) from the rim: the lift grows from 0 at the rim to `lift` three rings in
    hop = np.where(bnd, 0, 99); fr = list(np.nonzero(bnd)[0]); k = 0
    while fr and k < 6:
        k += 1; nx = []
        for i in fr:
            for e in bm.verts[i].link_edges:
                j = e.other_vert(bm.verts[i]).index
                if hop[j] > k: hop[j] = k; nx.append(j)
        fr = nx
    t = np.clip(hop / 6.0, 0, 1) ** 1.5
    for j, v in enumerate(bm.verts):
        i = U[j]; p = W[i] + N[i] * (0.0012 + lift * t[j])
        if bnd[j] and crest is None: p[2] = max(p[2], zl[i]) * 0.5 + p[2] * 0.5   # rim pulled toward the curve
        v.co = p
    if crest is None:   # smooth the rim line (two passes along the boundary loop)
        for _ in range(3):
            new = {}
            for v in bm.verts:
                if not v.is_boundary: continue
                nb = [e.other_vert(v) for e in v.link_edges if e.is_boundary]
                if len(nb) == 2: new[v] = (v.co * 2 + nb[0].co + nb[1].co) / 4
            for v, c in new.items(): v.co = c
    me2 = bpy.data.meshes.new('r_hair_new'); bm.to_mesh(me2); bm.free(); me2.uv_layers.new(name='UVMap')
    o = bpy.data.objects.new('r_hair_new', me2); bpy.context.scene.collection.objects.link(o)
    for n in groups_like: o.vertex_groups.new(name=n)
    o.vertex_groups['head'].add(list(range(len(me2.vertices))), 1.0, 'REPLACE')
    for p in me2.polygons: p.use_smooth = True
    return o

# ---------------- reusable hairstyle library (built on the shared base heads; build_hair.py) ----------------
def _path2(H, root, L, v0, clear=0.008, step=0.012, drift=(0, 0, 0), wave=0.0, ph=0.0, scalp=0.06):
    """like Hair.path, but starting along v0 (sideways from a parting) and hugging the scalp until it clears the head"""
    p = np.array(root, np.float32); out = [p.copy()]; v = np.array(v0, np.float32); v /= np.linalg.norm(v); s = 0.0
    hz = float(H.G['head'][2]); side = np.array([np.sign(root[0]) or 1.0, 0, 0], np.float32)
    while s < L:
        on_head = p[2] > hz + scalp
        g = np.array([drift[0], drift[1] if not on_head else drift[1] * 0.3, -1.0], np.float32); g /= np.linalg.norm(g)
        a = 0.25 if on_head else 0.5
        v = v * (1 - a) + g * a; v /= np.linalg.norm(v)
        e_ = H.F['eye']
        if p[1] > e_[1] - 0.075 and p[2] < e_[2] + 0.075 and abs(p[0]) < 0.08:   # over the forehead/temples: sweep sideways and back
            v = np.array([side[0] * 1.0, -0.7, -0.25], np.float32); v /= np.linalg.norm(v)
        q = p + v * (step if p[2] > hz - 0.04 else step * 2.4)
        if wave: q = q + side * wave * np.sin(s * 38 + ph) * 0.15
        e = H.F['eye']; m_ = H.F['mouth']   # keep the face clear: anything in front of the face is pushed out past the cheeks
        if q[1] > e[1] - 0.06 and m_[2] - 0.09 < q[2] < e[2] + 0.04:
            fw = 0.074 + clear + max(0.0, (q[1] - (e[1] - 0.06))) * 0.3
            if abs(q[0]) < fw: q[0] = side[0] * fw
        d, i = H.bt.query(q); cl = clear if q[2] > hz - 0.06 else clear + 0.012
        if d < cl: nrm = q - H.B[i]; nrm /= np.linalg.norm(nrm) + 1e-6; q = H.B[i] + nrm * cl
        dl = np.linalg.norm(q - p); v = (q - p) / (dl + 1e-6); p = q; s += dl; out.append(p.copy())
    return np.array(out)

def parted(H, cap, L, n=160, width=0.032, layers=3, wave=0.0, kind='straight', front_fall=0.35, back_to=None):
    """centre-parted hair: roots along the parting and over the scalp, strands flow sideways off the parting, over the temples and
    down; front roots fall in front of the shoulders (front_fall share), the rest behind. back_to: gather everything to the nape (braids)"""
    eye = H.F['eye']; hz = float(H.G['head'][2])
    top = cap[:, 2] > eye[2] + 0.02
    pl = cap[(np.abs(cap[:, 0]) < 0.012) & top]
    for k in range(layers):
        clear = 0.006 + 0.0065 * k
        # parting roots (both sides) + scalp roots
        roots = []
        for p in pl[H.R.choice(len(pl), size=min(len(pl), n // 3), replace=False)] if len(pl) else []:
            for sd in (-1, 1): roots.append((p + np.array([sd * 0.006, 0, 0], np.float32), sd))
        sc = cap[top | (cap[:, 1] < eye[1] - 0.09)]
        for p in sc[H.R.choice(len(sc), size=min(len(sc), n - len(roots)), replace=False)]: roots.append((p, np.sign(p[0]) or 1.0))
        for r, sd in roots:
            front = r[1] > eye[1] - 0.075
            v0 = (sd * 1.0, -0.35 if not front else -0.15, 0.05)
            fwd = front and H.R.random() < front_fall
            dr = (sd * 0.05, 0.3, 0) if fwd else (0, -0.18, 0)
            if back_to is not None: dr = (-sd * 0.15, -0.6, 0); v0 = (sd * 0.6, -0.8, 0)
            l = L * H.R.uniform(0.85, 1.05) * (0.85 if fwd else 1.0)
            o = r - H.hc; o /= np.linalg.norm(o) + 1e-6
            P = _path2(H, r + o * (clear - 0.004), l, v0, clear=clear, drift=dr, wave=wave, ph=H.R.random() * 6)
            H.strip(P, width * H.R.uniform(0.8, 1.2), kind, taper=0.55)

def ring(center, axis, r_in, r_out, groups, mat, name):
    """a metal hair/beard ring (torus) around `axis` at `center`, rigid to the head and chest like the strands it sits on"""
    bm = bmesh.new(); seg, tub = 14, 6; R = (r_in + r_out) / 2; t = (r_out - r_in) / 2
    a = np.array(axis, np.float32); a /= np.linalg.norm(a); u = np.cross(a, [0, 0, 1] if abs(a[2]) < 0.9 else [1, 0, 0]); u /= np.linalg.norm(u); w = np.cross(a, u)
    vs = []
    for i in range(seg):
        th = 2 * np.pi * i / seg; d = u * np.cos(th) + w * np.sin(th)
        for j in range(tub):
            ph = 2 * np.pi * j / tub; vs.append(bm.verts.new(center + d * (R + t * np.cos(ph)) + a * t * np.sin(ph) * 2.2))
    for i in range(seg):
        for j in range(tub):
            bm.faces.new([vs[i * tub + j], vs[((i + 1) % seg) * tub + j], vs[((i + 1) % seg) * tub + (j + 1) % tub], vs[i * tub + (j + 1) % tub]])
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free(); o = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(o)
    me.materials.append(mat)
    for n in groups: o.vertex_groups.new(name=n)
    o.vertex_groups['chest'].add(list(range(len(me.vertices))), 1.0, 'REPLACE')
    for p in me.polygons: p.use_smooth = True
    return o
