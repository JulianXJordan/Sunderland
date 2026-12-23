# race extras for batch 2+ (rigid to one bone of the game's 19): swept tubes (horns, tails, ears, spikes), the dragon-head field,
# and r_bare (the base's bare arms/shoulders with their own small marking texture: goliath tribal bands, dragonborn scales).
# Extras named r_x_sk_* wear the instance's skin material at runtime (UVs sit in the plain skin patch of the atlas).
import bpy, bmesh, numpy as np, math
import common as K
SKIN_UV = (0.0315, 0.985)   # the plain skin patch of the base atlas (h_bare / h_feet)
def _frames(P):
    T = np.gradient(P, axis=0); T /= np.linalg.norm(T, axis=1, keepdims=True) + 1e-9
    up = np.array([0, 0, 1.0]) if abs(T[0][2]) < 0.9 else np.array([1.0, 0, 0])
    N = [np.cross(up, T[0])]; N[0] /= np.linalg.norm(N[0])
    for i in range(1, len(P)):   # parallel transport
        n = N[-1] - T[i] * (N[-1] @ T[i]); N.append(n / (np.linalg.norm(n) + 1e-9))
    N = np.array(N); B = np.cross(T, N); return T, N, B
def sweep(name, P, RA, RB=None, seg=8, roll=0.0, mat=None, groups=(), bone='head', uv=None):
    """tube along P (n,3) with elliptic rings: RA along N, RB along B (default RA); closed with a tip vertex"""
    P = np.asarray(P, float); RA = np.asarray(RA, float); RB = RA if RB is None else np.asarray(RB, float)
    T, N, B = _frames(P); ca = math.cos(roll); sa = math.sin(roll); N, B = N * ca + B * sa, B * ca - N * sa
    V, F = [], []
    for i in range(len(P)):
        for k in range(seg):
            a = 2 * math.pi * k / seg; V.append(P[i] + N[i] * RA[i] * math.cos(a) + B[i] * RB[i] * math.sin(a))
    for i in range(len(P) - 1):
        for k in range(seg): F.append((i * seg + k, i * seg + (k + 1) % seg, (i + 1) * seg + (k + 1) % seg, (i + 1) * seg + k))
    V.append(P[-1] + T[-1] * 0.002); t = len(V) - 1
    for k in range(seg): F.append(((len(P) - 1) * seg + k, (len(P) - 1) * seg + (k + 1) % seg, t))
    V.append(P[0] - T[0] * 0.002); b = len(V) - 1
    for k in range(seg): F.append(((k + 1) % seg, k, b))
    return mesh(name, V, F, mat, groups, bone, uv)
def mesh(name, V, F, mat, groups, bone, uv=None):
    me = bpy.data.meshes.new(name); me.from_pydata([tuple(map(float, v)) for v in V], [], F); me.update()
    o = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(o)
    if mat is None and name.startswith('r_x_sk'): mat = skin_swatch()   # skin-coloured extras: own 4x4 swatch (no atlas lookup)
    if mat: me.materials.append(mat)
    for n in groups: o.vertex_groups.new(name=n)
    o.vertex_groups[bone].add(list(range(len(me.vertices))), 1.0, 'REPLACE')
    for p in me.polygons: p.use_smooth = True
    ul = me.uv_layers.new(name='UVMap')
    for l in ul.data: l.uv = uv or SKIN_UV
    return o
def skin_swatch():
    m = bpy.data.materials.get('m_xsk')
    if m: return m
    m = bpy.data.materials.new('m_xsk'); m.use_nodes = True; im = bpy.data.images.new('xsk', 4, 4); im.pixels = [0.8, 0.596, 0.478, 1.0] * 16; im.pack()
    t = m.node_tree.nodes.new('ShaderNodeTexImage'); t.image = im; m.node_tree.links.new(t.outputs['Color'], m.node_tree.nodes['Principled BSDF'].inputs['Base Color']); return m
def plain(name, rgb, rough=0.55):
    m = bpy.data.materials.get(name)
    if m: return m
    m = bpy.data.materials.new(name); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (*rgb, 1); b.inputs['Roughness'].default_value = rough; return m
def bez(pts, n):
    """Catmull-Rom through pts, n samples"""
    pts = np.asarray(pts, float); Q = np.vstack([2 * pts[0] - pts[1], pts, 2 * pts[-1] - pts[-2]]); out = []
    for t in np.linspace(0, len(pts) - 1, n):
        i = min(int(t), len(pts) - 2); u = t - i; p0, p1, p2, p3 = Q[i:i + 4]
        out.append(0.5 * ((2 * p1) + (-p0 + p2) * u + (2 * p0 - 5 * p1 + 4 * p2 - p3) * u * u + (-p0 + 3 * p1 - 3 * p2 + p3) * u ** 3))
    return np.array(out)
# ---------------------------------------------------------------- race pieces (H: head landmarks, posed race head, Blender axes, +y front)
def ram_horns(H, groups, k=1.0):
    """tiefling: ram horns rising from the upper forehead, curling back over the ears and forward again past the cheek"""
    mt = plain('m_horn', (0.09, 0.065, 0.055), 0.45); objs = []
    for sx in (-1, 1):
        root = np.array([sx * 0.038, H['eye'][1] - 0.035, H['eye'][2] + 0.075]); R0 = 0.064 * k; n = 28; P = []
        for i in range(n):
            t = i / (n - 1); a = math.radians(-10 + 340 * t); R = R0 * (1 - 0.35 * t)
            c = root + np.array([0, -R0 * math.cos(math.radians(-10)), -R0 * math.sin(math.radians(-10))])
            w = 0.115 * k * math.sin(min(1, t * 1.7) * math.pi / 2) + 0.01 * t
            P.append(c + np.array([sx * w, R * math.cos(a), R * math.sin(a)]))
        r = 0.026 * k * (1 - 0.85 * np.linspace(0, 1, n) ** 1.2)
        objs.append(sweep('r_x_horn' + ('L' if sx < 0 else 'R'), P, r, seg=8, mat=mt, groups=groups))
    return objs
def devil_tail(G, groups, k=1.0):
    mt = None; hp = G['hips']
    P = bez([[0, hp[1] - 0.1, hp[2] - 0.03], [0, hp[1] - 0.2, hp[2] - 0.22], [0.03, hp[1] - 0.25, hp[2] - 0.45], [0.08, hp[1] - 0.26, hp[2] - 0.63], [0.15, hp[1] - 0.2, hp[2] - 0.72]], 22)
    r = 0.019 * k * (1 - 0.55 * np.linspace(0, 1, len(P)))
    t = sweep('r_x_sk_tail', P, r, seg=7, mat=mt, groups=groups, bone='hips')
    # spade tip: a flat arrow head past the end
    d = P[-1] - P[-2]; d /= np.linalg.norm(d); Q = np.array([P[-1] - d * 0.01 + d * s for s in np.linspace(0, 0.075, 6)])
    wa = np.array([0.014, 0.04, 0.046, 0.034, 0.018, 0.001]) * k; wb = np.full(6, 0.006 * k)
    s = sweep('r_x_spade', Q, wa, wb, seg=6, roll=0.6, mat=plain('m_horn', (0.09, 0.065, 0.055)), groups=groups, bone='hips')
    return [t, s]
def dragon_tail(G, groups, k=1.0):
    hp = G['hips']
    P = bez([[0, hp[1] - 0.1, hp[2] - 0.04], [0, hp[1] - 0.24, hp[2] - 0.3], [0.02, hp[1] - 0.36, hp[2] - 0.62], [0.06, hp[1] - 0.5, hp[2] - 0.84]], 20)
    r = 0.075 * k * (1 - 0.92 * np.linspace(0, 1, len(P)) ** 0.9)
    o = [sweep('r_x_sk_tail', P, r, r * 0.85, seg=9, groups=groups, bone='hips')]
    mt = plain('m_spike', (0.2, 0.16, 0.1), 0.5)
    for i in range(3, len(P) - 3, 3):   # dorsal ridge spikes along the top of the tail
        d = P[i + 1] - P[i - 1]; d /= np.linalg.norm(d); up = np.cross(d, [1, 0, 0]); up = -up if up[2] < 0 else up; up /= np.linalg.norm(up)
        b = P[i] + up * r[i] * 0.8; h = 0.035 * k * (1 - i / len(P)) + 0.012
        o.append(sweep('r_x_ridge%d' % i, [b, b + up * h * 0.6 - d * h * 0.4, b + up * h - d * h * 0.9], [0.012 * k, 0.006 * k, 0.001], [0.004, 0.003, 0.001], seg=5, mat=mt, groups=groups, bone='hips'))
    return o
def dragon_head(H, groups, k=1.0):
    """two swept-back horns + cheek frills (spikes fanned out behind the jaw)"""
    hm = plain('m_horn', (0.2, 0.15, 0.1), 0.5); fm = plain('m_frill', (0.42, 0.14, 0.13), 0.6); o = []; e = H['eye']
    for sx in (-1, 1):
        L = 'L' if sx < 0 else 'R'
        P = bez([[sx * 0.035, e[1] - 0.06, e[2] + 0.06], [sx * 0.05, e[1] - 0.13, e[2] + 0.09], [sx * 0.06, e[1] - 0.22, e[2] + 0.12], [sx * 0.065, e[1] - 0.29, e[2] + 0.17]], 14)
        o.append(sweep('r_x_horn' + L, P, 0.017 * k * (1 - 0.9 * np.linspace(0, 1, 14)), seg=7, mat=hm, groups=groups))
        for j, (dz, ln) in enumerate(((0.03, 0.11), (-0.005, 0.12), (-0.04, 0.1), (-0.07, 0.075))):
            b = np.array([sx * 0.062, e[1] - 0.075, e[2] + dz]); d = np.array([sx * 0.5, -0.8, 0.25 - 0.15 * j]); d /= np.linalg.norm(d)
            P = [b, b + d * ln * 0.5, b + d * ln * k]
            o.append(sweep('r_x_frill%s%d' % (L, j), P, [0.016 * k, 0.009 * k, 0.001], [0.004, 0.003, 0.001], seg=5, roll=0.0, mat=fm, groups=groups))
    return o
def goblin_ears(H, groups, k=1.0):
    o = []; e = H['ear']
    for sx in (-1, 1):
        b = np.array([sx * abs(e[0]) * 0.92, e[1] - 0.005, e[2] + 0.005])
        P = bez([b, b + np.array([sx * 0.06, -0.012, 0.022]) * k, b + np.array([sx * 0.13, -0.03, 0.045]) * k, b + np.array([sx * 0.18, -0.045, 0.058]) * k], 12)
        t = np.linspace(0, 1, 12); wa = (0.034 * (1 - t) ** 0.8 * (0.6 + 0.4 * np.sin(np.minimum(1, t * 3) * math.pi / 2)) + 0.002) * k
        o.append(sweep('r_x_sk_ear' + ('L' if sx < 0 else 'R'), P, wa, np.full(12, 0.0065 * k) * (1 - 0.6 * t), seg=8, roll=math.pi / 2, groups=groups))
    return o
def goggles(H, groups, k=1.0):
    """gnome brass goggles pushed up on the forehead + a leather strap round the head"""
    br = plain('m_brass', (0.55, 0.38, 0.16), 0.35); gl = plain('m_lens', (0.12, 0.35, 0.32), 0.15); lt = plain('m_strap', (0.22, 0.14, 0.08), 0.7); e = H['eye']; o = []
    c = np.array([0, H['hc'][1], e[2] + 0.07 * k]); ry = H['ry'] * 1.13; rx = H['rx'] * 1.1; n = 28
    P = [c + np.array([rx * math.sin(a), ry * math.cos(a), 0.0]) for a in np.linspace(0, 2 * math.pi, n)]
    o.append(sweep('r_x_strap', P, np.full(n, 0.006), np.full(n, 0.013), seg=4, mat=lt, groups=groups))
    for sx in (-1, 1):
        b = np.array([sx * 0.036, c[1] + ry * 0.93, c[2] + 0.008]); P = [b, b + np.array([0, 0.026, 0.008])]
        o.append(sweep('r_x_gog' + ('L' if sx < 0 else 'R'), P, [0.022, 0.02], seg=10, mat=br, groups=groups))
        o.append(sweep('r_x_lens' + ('L' if sx < 0 else 'R'), [b + np.array([0, 0.022, 0.006]), b + np.array([0, 0.025, 0.007])], [0.017, 0.014], seg=10, mat=gl, groups=groups))
    return o
# ---------------------------------------------------------------- shape fields on the race skin (world verts -> new verts)
def snout_field(H, L=0.085, narrow=0.32, lift=0.014):
    e = H['eye']; ex = 0.032
    def f(W):
        x, y, z = W[:, 0], W[:, 1], W[:, 2]; dz = z - e[2]
        fy = np.clip((y - (e[1] - 0.045)) / 0.07, 0, 1)
        top = np.where(np.abs(x) < 0.02, 0.02, -0.02)   # the nose ridge rises to the brow; the eyes stay clear at the sides
        band = np.clip((top - dz) / 0.03, 0, 1) * np.clip((dz + 0.125) / 0.04, 0, 1)
        de = np.minimum(np.hypot(x - ex, dz), np.hypot(x + ex, dz)); band *= np.clip((de - 0.02) / 0.02, 0, 1)   # eyes and lids untouched
        g = fy * band; Wn = W.copy(); f.g = g
        Wn[:, 1] += L * g; Wn[:, 0] *= 1 - narrow * g * fy; Wn[:, 2] += lift * g * np.clip((dz + 0.04) / 0.04, -1, 1)   # muzzle out, tapering, flat top
        return Wn
    return f
def ears_flat(H):
    """dragonborn: the human ears pressed flat into the head (the frills sit there)"""
    e = H['ear']
    def f(W):
        m = (np.abs(W[:, 0]) > abs(e[0]) * 0.8) & (np.abs(W[:, 1] - e[1]) < 0.04) & (np.abs(W[:, 2] - e[2]) < 0.045)
        Wn = W.copy(); Wn[m, 0] = np.sign(W[m, 0]) * np.minimum(np.abs(W[m, 0]), abs(e[0]) * 0.86); return Wn
    return f
# ---------------------------------------------------------------- r_bare: the base's bare arms with their own marking texture
def bare_marks(o, kind, sk_rgb, size=256):
    """per-loop cylindrical UVs round each arm (u wraps; repeat sampling) and a procedural pattern: 'tribal' bands (goliath),
    'scales' (dragonborn). The texture is drawn in the skin median colour, so the runtime skin tint applies unchanged."""
    me = o.data; Wv = K.world_verts(o); ul = me.uv_layers.active.data
    for p in me.polygons:
        us = []
        for li in p.loop_indices:
            v = Wv[me.loops[li].vertex_index]; cx = 0.2 * np.sign(v[0]) if abs(v[0]) > 0.12 else 0.0
            u = (math.atan2(v[1], (v[0] - cx) * np.sign(v[0] or 1)) / (2 * math.pi)) % 1.0; us.append([u, (v[2] - 0.85) / 0.75])
        us = np.array(us)
        if us[:, 0].max() - us[:, 0].min() > 0.5: us[us[:, 0] < 0.5, 0] += 1
        for li, uvv in zip(p.loop_indices, us): ul[li].uv = tuple(uvv)
    yy, xx = np.mgrid[0:size, 0:size] / size; img = np.ones((size, size, 3)) * np.array(sk_rgb)
    if kind == 'tribal':   # chevron bands on the shoulder and upper arm, a double band above the elbow
        a = np.zeros_like(xx)
        for v0 in (0.62, 0.72):
            ch = np.abs(((xx * 6) % 1) - 0.5) * 0.06; d = np.abs(yy - (v0 + ch)); a = np.maximum(a, np.clip(1 - d / 0.012, 0, 1))
        for v0 in (0.42, 0.455): a = np.maximum(a, np.clip(1 - np.abs(yy - v0) / 0.007, 0, 1))
        tri = (yy > 0.76) & (yy < 0.86) & (np.abs(((xx * 4) % 1) - 0.5) < (0.86 - yy) * 2.5); a = np.maximum(a, tri * 0.9)
        img = img * (1 - 0.62 * a[..., None])
    elif kind in ('cracks', 'facets'):   # voronoi cells in UV space: emberkin glowing fissures / shardborn bright facet edges
        rng = np.random.default_rng(3); pts = rng.uniform(0, 1, (220, 2)); from scipy.spatial import cKDTree as KD
        Q = np.stack([xx.ravel(), yy.ravel()], 1); allp = np.concatenate([pts + [dx, 0] for dx in (-1, 0, 1)]); d, i = KD(allp).query(Q, k=2)
        e = np.clip(1 - (d[:, 1] - d[:, 0]) / (0.004 if kind == 'cracks' else 0.008), 0, 1) * (((i[:, 0] + i[:, 1]) % 3 == 0) if kind == 'cracks' else 1); e = e.reshape(size, size); var = rng.uniform(0.85, 1.12, len(allp))[i[:, 0]].reshape(size, size)
        if kind == 'cracks': img = np.array([0.07, 0.055, 0.05]) * var[..., None] * (1 - e[..., None]) + np.array([1.0, 0.42, 0.08]) * e[..., None]
        else: img = np.clip(img * (var[..., None] ** 3) * (1 + 0.5 * e[..., None]), 0, 1)
    elif kind in ('fur', 'spots'):
        rng = np.random.default_rng(4); n = rng.normal(0, 1, (size, size)); from scipy.ndimage import gaussian_filter
        st = gaussian_filter(n, (6, 0.7), mode='wrap'); st = st / (st.std() + 1e-6); img = img * (1 + 0.12 * st[..., None])
        if kind == 'spots':
            sp = gaussian_filter(rng.normal(0, 1, (size, size)), 5, mode='wrap'); sp = sp / sp.std(); img = img * (1 - 0.55 * np.clip((sp - 1.0) * 2, 0, 1)[..., None])
    elif kind == 'scales':
        sc = 30; q = np.stack([xx * sc * 1.5, yy * sc * 1.6], -1); r = q.copy(); r[..., 0] += (np.floor(r[..., 1]) % 2) * 0.5
        f = np.abs(r - np.floor(r) - 0.5); edge = np.clip(1 - np.minimum(0.5 - f[..., 0], 0.5 - f[..., 1]) / 0.12, 0, 1)
        img = img * (1 - 0.38 * edge[..., None]) * (0.92 + 0.1 * (1 - f[..., 1:2]))
    im = bpy.data.images.new('bare_' + kind, size, size); im.pixels = np.concatenate([img[::-1][::-1], np.ones((size, size, 1))], -1).astype(np.float32).ravel().tolist(); im.pack()
    mt = bpy.data.materials.new('m_bare_' + kind); mt.use_nodes = True; t = mt.node_tree.nodes.new('ShaderNodeTexImage'); t.image = im
    mt.node_tree.links.new(t.outputs['Color'], mt.node_tree.nodes['Principled BSDF'].inputs['Base Color']); mt.node_tree.nodes['Principled BSDF'].inputs['Roughness'].default_value = 0.6
    me.materials.clear(); me.materials.append(mt)
# ---------------------------------------------------------------- batch 3
def halo(H, groups, k=1.0):
    """aasimar: a thin gold ring standing behind the head (the runtime makes x_halo self-lit)"""
    e = H['eye']; c = np.array([0, H['hc'][1] - H['ry'] - 0.035, e[2] + 0.07]); R = 0.15 * k; n = 40
    P = [c + np.array([R * math.cos(a), 0.0, R * math.sin(a)]) for a in np.linspace(0, 2 * math.pi, n)]
    return [sweep('r_x_halo', P, np.full(n, 0.0045), seg=6, mat=plain('m_halo', (1.0, 0.82, 0.42), 0.3), groups=groups)]
def firbolg_ears(H, groups, k=1.0):
    """firbolg: long soft ears hanging out and down from the side of the head (cow-like), skin material"""
    o = []; e = H['ear']
    for sx in (-1, 1):
        b = np.array([sx * abs(e[0]) * 0.95, e[1] - 0.005, e[2] + 0.02])
        P = bez([b, b + np.array([sx * 0.05, 0.01, 0.0]) * k, b + np.array([sx * 0.1, 0.02, -0.025]) * k, b + np.array([sx * 0.135, 0.025, -0.07]) * k], 12)
        t = np.linspace(0, 1, 12); wa = (0.034 * np.sin(np.clip(t * 1.0 + 0.2, 0, 1) * math.pi) ** 0.7 + 0.006) * k
        o.append(sweep('r_x_sk_ear' + ('L' if sx < 0 else 'R'), P, wa, np.full(12, 0.007 * k) * (1 - 0.5 * t), seg=8, roll=math.pi / 2, groups=groups))
    return o
# ---------------------------------------------------------------- batch 4
def _alpha(name, rgb, a, rough=0.3):
    m = plain(name, rgb, rough); b = m.node_tree.nodes['Principled BSDF']; b.inputs['Alpha'].default_value = a
    try: m.surface_render_method = 'BLENDED'
    except Exception: m.blend_method = 'BLEND'
    return m
def fey_wings(G, groups, k=1.0):
    """four dragonfly wings from the shoulder blades (rigid to the chest), thin translucent panels"""
    mt = _alpha('m_wing', (0.62, 0.7, 0.98), 0.62); c = np.array(G['chest']); o = []
    for sx in (-1, 1):
        for j, (ang, ln, wd) in enumerate(((0.55, 0.62, 0.13), (-0.35, 0.48, 0.1))):
            b = c + np.array([sx * 0.05, -0.13, 0.2 - 0.08 * j]); d = np.array([sx * math.cos(ang) * 0.75, -0.35, math.sin(ang)]); d /= np.linalg.norm(d)
            t = np.linspace(0, 1, 10); P = [b + d * ln * k * u for u in t]; wa = (wd * np.sin(np.clip(t * 1.05 + 0.04, 0, 1) * math.pi) ** 0.8 + 0.004) * k
            o.append(sweep('r_x_wing%s%d' % ('L' if sx < 0 else 'R', j), P, wa, np.full(10, 0.002), seg=6, roll=math.pi / 2 if j == 0 else math.pi / 2, mat=mt, groups=groups, bone='chest'))
    return o
def fins(H, groups, k=1.0):
    """undine: ribbed fan fins in place of ears (skin material)"""
    o = []; e = H['ear']
    for sx in (-1, 1):
        b = np.array([sx * abs(e[0]) * 0.95, e[1] - 0.01, e[2]])
        for j, (dy, dz, ln) in enumerate(((0.0, 0.035, 0.12), (-0.02, 0.015, 0.135), (-0.035, -0.01, 0.11))):
            d = np.array([sx * 0.7, -0.45 + dy * 4, 0.45 + dz * 6]); d /= np.linalg.norm(d)
            o.append(sweep('r_x_sk_fin%s%d' % ('L' if sx < 0 else 'R', j), [b, b + d * ln * 0.5 * k, b + d * ln * k], [0.026 * k, 0.018 * k, 0.001], [0.003, 0.002, 0.001], seg=5, roll=math.pi / 2, groups=groups))
    return o
def flames(H, groups, k=1.0):
    """emberkin: tongues of flame rising off the scalp (self-lit at runtime: x_flame)"""
    rng = np.random.default_rng(5); mt = plain('m_flame', (1.0, 0.45, 0.08), 0.6); e = H['eye']; o = []
    for i in range(16):
        a = rng.uniform(0, 2 * math.pi); r = rng.uniform(0.2, 1.0)
        b = np.array([math.cos(a) * H['rx'] * 0.75 * r, H['hc'][1] + math.sin(a) * H['ry'] * 0.8 * r - 0.01, e[2] + 0.085 - 0.03 * r ** 2])
        h = rng.uniform(0.09, 0.17) * k * (1.15 - 0.4 * r); lean = np.array([b[0] * 0.8, -0.05 + (b[1] - H['hc'][1]) * 0.5, 0])
        P = bez([b, b + np.array([0, 0, h * 0.4]) + lean * 0.3, b + np.array([rng.uniform(-0.01, 0.01), 0, h * 0.75]) + lean * 0.8, b + np.array([rng.uniform(-0.02, 0.02), -0.01, h]) + lean], 8)
        o.append(sweep('r_x_flame%d' % i, P, (0.016 * (1 - np.linspace(0, 1, 8)) ** 0.8 + 0.0008) * k, seg=5, mat=mt, groups=groups))
    return o
def crystals(G, H, groups, k=1.0):
    """shardborn: faceted crystal clusters -- a crown on the head, spurs on the shoulders, forearms and shins (rigid to those bones)"""
    mt = plain('m_crystal', (0.36, 0.48, 0.95), 0.12); rng = np.random.default_rng(9); o = []; e = H['eye']
    def shard(nm, base, d, ln, w, bone):
        d = d / np.linalg.norm(d); P = [base, base + d * ln * 0.55, base + d * ln]
        o.append(sweep(nm, P, [w, w * 0.8, 0.0008], seg=4, roll=rng.uniform(0, 1), mat=mt, groups=groups, bone=bone))
    for i in range(9):   # crown: swept back and up from the crown of the head
        a = (i - 4) / 4.0; b = np.array([a * H['rx'] * 0.7, H['hc'][1] - 0.02 - abs(a) * 0.02, e[2] + 0.085 - abs(a) * 0.025])
        shard('r_x_cr_head%d' % i, b, np.array([a * 0.6, -0.5 - abs(a) * 0.2, 1.0]), (0.11 - abs(a) * 0.04) * k, 0.016 * k, 'head')
    for sx, L in ((-1, 'L'), (1, 'R')):
        u = np.array(G['uarm.' + L]); f = np.array(G['farm.' + L]); hd = np.array(G['hand.' + L]); sh = np.array(G['shin.' + L]); ft = np.array(G['foot.' + L])
        for i in range(4): shard('r_x_cr_sh%s%d' % (L, i), u + np.array([sx * 0.02, -0.02 + 0.015 * i, 0.04 - 0.02 * i]), np.array([sx * 0.8, -0.3 + 0.2 * i, 0.8]), (0.15 - 0.02 * i) * k, 0.02 * k, 'uarm.' + L)
        for i in range(3):
            p = f + (hd - f) * (0.25 + 0.22 * i) + np.array([sx * 0.03, -0.015, 0]); shard('r_x_cr_fa%s%d' % (L, i), p, np.array([sx * 1.0, -0.4, 0.3]), 0.06 * k, 0.011 * k, 'farm.' + L)
        for i in range(3):
            p = sh + (ft - sh) * (0.45 + 0.15 * i) + np.array([sx * 0.035, -0.02, 0]); shard('r_x_cr_sn%s%d' % (L, i), p, np.array([sx * 0.9, -0.5, 0.5]), 0.055 * k, 0.011 * k, 'shin.' + L)
    return o
def fangs(H, groups, k=1.0):
    """dhampir: two slim upper canines just past the lip line"""
    m = H['mouth']; mt = plain('m_tooth', (0.92, 0.9, 0.84), 0.3); o = []
    for sx in (-1, 1):
        b = np.array([m[0] + sx * 0.012, m[1] + 0.002, m[2] + 0.004]); o.append(sweep('r_x_fang' + ('L' if sx < 0 else 'R'), [b, b + np.array([0, 0.002, -0.009]), b + np.array([0, 0.003, -0.016])], [0.0028, 0.002, 0.0003], seg=6, mat=mt, groups=groups))
    return o
# ---------------------------------------------------------------- batch 5 (beast heads)
def _ears_up(H, groups, k, ln, wd, tilt, name='r_x_sk_ear'):
    o = []; e = H['eye']
    for sx in (-1, 1):
        b = np.array([sx * H['rx'] * 0.62, H['hc'][1] - 0.01, e[2] + 0.075]); d = np.array([sx * tilt, -0.15, 1.0]); d /= np.linalg.norm(d)
        t = np.linspace(0, 1, 8); P = [b + d * ln * k * u for u in t]
        o.append(sweep(name + ('L' if sx < 0 else 'R'), P, (wd * (1 - t) ** 0.9 + 0.002) * k, np.full(8, 0.008 * k) * (1 - 0.6 * t), seg=6, roll=0.0, groups=groups))
    return o
def wolf_ears(H, groups, k=1.0): return _ears_up(H, groups, k, 0.15, 0.06, 0.3)
def cat_ears(H, groups, k=1.0): return _ears_up(H, groups, k, 0.11, 0.055, 0.42)
def bull_horns(H, groups, k=1.0):
    mt = plain('m_bhorn', (0.8, 0.74, 0.62), 0.45); o = []; e = H['eye']
    for sx in (-1, 1):
        b = np.array([sx * H['rx'] * 0.8, H['hc'][1] + 0.01, e[2] + 0.07])
        P = bez([b, b + np.array([sx * 0.09, 0.0, 0.01]) * k, b + np.array([sx * 0.17, 0.02, 0.06]) * k, b + np.array([sx * 0.2, 0.05, 0.15]) * k], 16)
        r = 0.03 * k * (1 - 0.92 * np.linspace(0, 1, 16)); o.append(sweep('r_x_horn' + ('L' if sx < 0 else 'R'), P, r, seg=8, mat=mt, groups=groups))
    return o
def nose_ring(H, groups, k=1.0):
    m = H['mouth']; c = np.array([0, m[1] + 0.135, m[2] + 0.004]); n = 16; R = 0.018
    P = [c + np.array([R * math.sin(a), 0.004 * math.cos(a), -R * math.cos(a) + R * 0.3]) for a in np.linspace(0, 2 * math.pi, n)]
    return [sweep('r_x_ring', P, np.full(n, 0.0025), seg=5, mat=plain('m_brass', (0.55, 0.38, 0.16), 0.35), groups=groups)]
def _tail(G, groups, name, pts, r0, rend=0.1, ry=None, seg=8):
    hp = G['hips']; P = bez([[hp[0] + p[0], hp[1] + p[1], hp[2] + p[2]] for p in pts], 20); t = np.linspace(0, 1, 20)
    r = r0 * (1 - (1 - rend) * t) if ry is None else r0 * ry(t)
    return sweep(name, P, r, seg=seg, groups=groups, bone='hips')
def wolf_tail(G, groups, k=1.0): return [_tail(G, groups, 'r_x_sk_tail', [[0, -0.1, -0.03], [0, -0.2, -0.15], [0, -0.26, -0.35], [0, -0.27, -0.55]], 0.06 * k, ry=lambda t: 0.45 + 0.9 * np.sin(np.clip(t, 0, 1) * math.pi) ** 0.8 * (1 - 0.5 * t) + 0.02)]
def cat_tail(G, groups, k=1.0): return [_tail(G, groups, 'r_x_sk_tail', [[0, -0.1, -0.03], [0.02, -0.2, -0.3], [0.08, -0.22, -0.6], [0.16, -0.14, -0.8], [0.22, -0.12, -0.72]], 0.02 * k, rend=0.6, seg=7)]
def bull_tail(G, groups, k=1.0):
    t = _tail(G, groups, 'r_x_sk_tail', [[0, -0.12, -0.02], [0, -0.17, -0.25], [0, -0.17, -0.5]], 0.014 * k, rend=0.7, seg=6)
    hp = G['hips']; b = np.array([hp[0], hp[1] - 0.17, hp[2] - 0.48])
    tuft = sweep('r_x_tuft', [b, b + np.array([0, -0.01, -0.06]), b + np.array([0, -0.01, -0.12])], [0.012, 0.025, 0.002], seg=7, mat=plain('m_tuft', (0.1, 0.07, 0.05), 0.9), groups=groups, bone='hips')
    return [t, tuft]
def croc_tail(G, groups, k=1.0):
    o = dragon_tail(G, groups, k * 0.95); return o
def lizard_crest(H, groups, k=1.0):
    """saurian / kobold: a row of spines down the back of the skull"""
    mt = plain('m_spike', (0.2, 0.16, 0.1), 0.5); o = []; e = H['eye']
    for i in range(6):
        b = np.array([0, H['hc'][1] - 0.02 - 0.03 * i, e[2] + 0.08 - 0.022 * i * i * 0.3]); h = (0.045 - 0.004 * i) * k
        o.append(sweep('r_x_crest%d' % i, [b, b + np.array([0, -h * 0.4, h * 0.6]), b + np.array([0, -h * 0.9, h])], [0.012 * k, 0.006 * k, 0.001], [0.003, 0.002, 0.001], seg=5, mat=mt, groups=groups))
    return o
def kobold_head(H, groups, k=1.0): return dragon_head(H, groups, k * 0.75)
def smooth_region(o, w, iters=14, keep_eyes=None):
    """Laplacian smoothing of a mesh region (weights w in 0..1) applied equally to every shape key: erases the human lips, brows and
    nose detail left on a pushed-out muzzle so it reads as one smooth snout"""
    me = o.data; n = len(me.vertices); E = np.array([e.vertices[:] for e in me.edges]); deg = np.bincount(E.ravel(), minlength=n).astype(np.float32)
    kb = me.shape_keys.key_blocks; B = np.empty(n * 3, np.float32); kb[0].data.foreach_get('co', B); B = B.reshape(-1, 3); S = B.copy()
    bnd = np.zeros(n, bool)
    import bmesh as _bm
    bm = _bm.new(); bm.from_mesh(me); bm.verts.ensure_lookup_table(); bnd[[v.index for v in bm.verts if v.is_boundary]] = True; bm.free()
    a = (np.clip(w, 0, 1) * ~bnd)[:, None] * 0.6
    for _ in range(iters):
        acc = np.zeros_like(S); np.add.at(acc, E[:, 0], S[E[:, 1]]); np.add.at(acc, E[:, 1], S[E[:, 0]])
        S = S + a * (acc / np.maximum(deg, 1)[:, None] - S)
    D = S - B
    for k in kb:
        c = np.empty(n * 3, np.float32); k.data.foreach_get('co', c); k.data.foreach_set('co', (c.reshape(-1, 3) + D).ravel())
    me.update()
# ---------------------------------------------------------------- heavy arms (Julian's batch-1 orc review: arms thin, smooth, stiff)
def _vg(o, names):
    """(n,) summed weights of the named vertex groups"""
    idx = {g.index: g.name for g in o.vertex_groups}; w = np.zeros(len(o.data.vertices), np.float32)
    for v in o.data.vertices:
        for g in v.groups:
            if idx[g.group] in names: w[v.index] += g.weight
    return w
def arm_bulk(o, G, prof, hand_scale=1.0, trap=0.0, muscle=0.0):
    """race arm mass on a skinned piece (r_bare arms/shoulders, r_skin hands): every vertex hung on an arm is pushed out from the arm's
    bone axis by prof(t) (t: 0 shoulder joint .. 1 elbow .. 2 wrist), hands scale about the wrist; the same displacement goes onto
    every shape key, so the build morphs still add on top. trap: lift of the trapezius ridge between neck and shoulder (m)."""
    Wv = K.world_verts(o); D = np.zeros_like(Wv); SH = np.zeros(len(Wv), np.float32)
    for L in ('L', 'R'):
        u, f, h = (np.array(G[b + '.' + L], float) for b in ('uarm', 'farm', 'hand'))
        aw = _vg(o, {'uarm.' + L, 'farm.' + L, 'hand.' + L}) + 0.6 * _vg(o, {'clav.' + L})
        side = (Wv[:, 0] * np.sign(u[0]) > 0.02)
        m = (aw > 0.02) & side
        if not m.any(): continue
        P = Wv[m]; best = None
        for k, (a, b) in enumerate(((u, f), (f, h))):
            d = b - a; t = np.clip(((P - a) @ d) / (d @ d), 0, 1); C = a + t[:, None] * d; dist = np.linalg.norm(P - C, axis=1)
            cand = (dist, C, t + k)
            best = cand if best is None else tuple(np.where((cand[0] < best[0])[:, None] if x.ndim == 2 else cand[0] < best[0], x, y) for x, y in zip(cand, best))
        _, C, t = best
        core = aw[m] > 0.5   # scale about each cross-section's own centre (the mesh is not centred on the game's bone line)
        bins = np.clip((t * 20).astype(int), 0, 40); Cc = C.copy()
        for bi in np.unique(bins):
            sel = bins == bi; ref = sel & core
            if ref.sum() >= 6:
                ctr = P[ref].mean(0); ax = (f - u) if bi < 20 else (h - f); ax = ax / np.linalg.norm(ax)
                off = ctr - C[sel].mean(0); off -= ax * (off @ ax); Cc[sel] = C[sel] + off
        C = Cc
        # shoulder side of the upper-arm head: blend t below 0 by distance above the joint
        s = prof(t)
        if muscle:   # muscle groups round the arm: deltoid cap (outside), biceps (front), triceps (back), forearm extensor ridge
            Rv = P - C; lat = np.array([np.sign(u[0]), 0, 0]); fr = np.array([0, 1.0, 0])
            phi = np.arctan2(Rv @ fr, Rv @ lat)
            g = lambda c, w: np.exp(-((t - c) / w) ** 2); ang = lambda c, w: np.exp(-(np.angle(np.exp(1j * (phi - c))) / w) ** 2)
            bump = (0.14 * g(0.18, 0.16) * ang(0.0, 1.0) + 0.16 * g(0.6, 0.18) * ang(np.pi / 2, 0.8) + 0.12 * g(0.5, 0.22) * ang(-np.pi / 2, 0.9)
                    + 0.13 * g(1.25, 0.18) * ang(np.pi / 4, 0.9) - 0.05 * g(0.95, 0.06))
            s = s * (1 + muscle * bump)
            # shading: muscle bellies light, the seams between them dark (deltoid edge, biceps|triceps line, elbow crease, forearm ridge)
            seam = (np.exp(-((t - 0.42) / 0.05) ** 2) * ang(0.0, 1.2) + 0.8 * np.exp(-((t - 0.95) / 0.05) ** 2)
                    + 0.7 * g(0.6, 0.3) * (ang(0.0, 0.25) + ang(np.pi, 0.25)) + 0.6 * g(1.3, 0.25) * ang(-np.pi / 4, 0.3))
            SH[np.nonzero(m)[0]] = np.clip(bump / 0.12, 0, 1.2) - 1.1 * seam
        Dn = (P - C) * (s[:, None] - 1)
        hw = _vg(o, {'hand.' + L})[m]
        if hand_scale != 1.0: Dn = Dn * (1 - hw[:, None]) + ((P - h) * (hand_scale - 1)) * hw[:, None]
        D[m] = Dn * np.clip(aw[m], 0, 1)[:, None]; SH[np.nonzero(m)[0]] *= np.clip(aw[m], 0, 1)
    if trap:
        cw = _vg(o, {'clav.L', 'clav.R', 'neck'}); top = np.clip((Wv[:, 2] - (G['uarm.L'][2] - 0.02)) / 0.06, 0, 1)
        ax = np.abs(Wv[:, 0]); mid = np.clip(1 - np.abs(ax - 0.1) / 0.07, 0, 1)
        D[:, 2] += trap * cw * top * mid
    me = o.data; E = np.array([e.vertices[:] for e in me.edges]); n = len(Wv); deg = np.maximum(np.bincount(E.ravel(), minlength=n), 1).astype(np.float32)[:, None]
    for _ in range(5):   # no tears where the nearest segment or the section centre switches (elbow, armpit)
        acc = np.zeros_like(D); np.add.at(acc, E[:, 0], D[E[:, 1]]); np.add.at(acc, E[:, 1], D[E[:, 0]]); D = 0.4 * D + 0.6 * acc / deg
        a1 = np.zeros(n, np.float32); np.add.at(a1, E[:, 0], SH[E[:, 1]]); np.add.at(a1, E[:, 1], SH[E[:, 0]]); SH = 0.5 * SH + 0.5 * a1 / deg[:, 0]
    _, inv = np.unique(np.round(Wv * 2e3).astype(np.int64), axis=0, return_inverse=True); inv = inv.ravel()   # weld split vertices (UV seams)
    cnt = np.bincount(inv).astype(np.float32)[:, None]; Dg = np.zeros((cnt.shape[0], 3)); np.add.at(Dg, inv, D); D = Dg[inv] / cnt[inv]
    o['shade'] = SH.tolist()
    M = np.array(o.matrix_world, np.float32); Dl = D @ np.linalg.inv(M)[:3, :3].T
    for kb in o.data.shape_keys.key_blocks:
        a = np.empty(len(kb.data) * 3, np.float32); kb.data.foreach_get('co', a); kb.data.foreach_set('co', (a.reshape(-1, 3) + Dl).ravel())
    o.data.update()
def smooth_arm_weights(o, iters=6, zone=0.09, G=None):
    """wider, smoother skin-weight blends round the shoulder and elbow joints (less pinching / candy-wrapping when the arm bends):
    neighbour-averaging of the arm-chain weights for vertices within `zone` m of a joint, then renormalised"""
    me = o.data; n = len(me.vertices); E = np.array([e.vertices[:] for e in me.edges]); names = [g.name for g in o.vertex_groups]
    Wm = np.zeros((n, len(names)), np.float32)
    for v in me.vertices:
        for g in v.groups: Wm[v.index, g.group] = g.weight
    Wv = K.world_verts(o); joints = [np.array(G[b + '.' + L]) for b in ('uarm', 'farm') for L in ('L', 'R')]
    near = np.zeros(n, np.float32)
    for j in joints: near = np.maximum(near, np.clip(1 - np.linalg.norm(Wv - j, axis=1) / zone, 0, 1))
    chain = [i for i, nm in enumerate(names) if nm.split('.')[0] in ('clav', 'uarm', 'farm', 'hand', 'chest')]
    deg = np.bincount(E.ravel(), minlength=n).astype(np.float32)
    for _ in range(iters):
        acc = np.zeros_like(Wm); np.add.at(acc, E[:, 0], Wm[E[:, 1]]); np.add.at(acc, E[:, 1], Wm[E[:, 0]]); avg = acc / np.maximum(deg, 1)[:, None]
        Wm[:, chain] = Wm[:, chain] + near[:, None] * 0.7 * (avg[:, chain] - Wm[:, chain])
    Wm = np.maximum(Wm, 0); Wm /= np.maximum(Wm.sum(1, keepdims=True), 1e-6)
    for i, g in enumerate(o.vertex_groups):
        nz = np.nonzero(Wm[:, i] > 1e-3)[0]; g.remove(list(range(n)))
        for k in nz: g.add([int(k)], float(Wm[k, i]), 'REPLACE')
def shade_uv(o, base_rgb, strength=1.0, size=64):
    """muscle definition on a piece whose UVs point at one plain skin patch: each vertex gets a shade from its local concavity
    (Laplacian along the normal: grooves between muscles darker, bulges lighter); u indexes a 1-D gradient texture in the skin median
    colour, so the runtime tint still applies. Basis-key geometry (after arm_bulk)."""
    me = o.data; n = len(me.vertices); kb = me.shape_keys.key_blocks
    B = np.empty(n * 3, np.float32); kb[0].data.foreach_get('co', B); B = B.reshape(-1, 3)
    E = np.array([e.vertices[:] for e in me.edges]); deg = np.bincount(E.ravel(), minlength=n).astype(np.float32)
    acc = np.zeros_like(B); np.add.at(acc, E[:, 0], B[E[:, 1]]); np.add.at(acc, E[:, 1], B[E[:, 0]]); lap = acc / np.maximum(deg, 1)[:, None] - B
    F = np.array([p.vertices[:3] for p in me.polygons]); fn = np.cross(B[F[:, 1]] - B[F[:, 0]], B[F[:, 2]] - B[F[:, 0]])
    N = np.zeros_like(B)
    for k in range(3): np.add.at(N, F[:, k], fn)
    N /= np.linalg.norm(N, axis=1, keepdims=True) + 1e-9
    cav = (lap * N).sum(1)   # > 0: the neighbours sit outside = a groove
    for _ in range(2):   # soften
        a2 = np.zeros(n); np.add.at(a2, E[:, 0], cav[E[:, 1]]); np.add.at(a2, E[:, 1], cav[E[:, 0]]); cav = 0.5 * cav + 0.5 * a2 / np.maximum(deg, 1)
    sc = np.percentile(np.abs(cav), 95) + 1e-9; sh = np.clip(-cav / sc, -1, 1) * 0.35
    if 'shade' in o.keys(): sh = sh + np.array(o['shade'], np.float32)
    sh = np.clip(sh * strength, -1, 1)   # -1 groove .. +1 bulge
    u = 0.5 + 0.45 * sh
    uvl = me.uv_layers.active.data; li = np.empty(len(me.loops), np.int64); me.loops.foreach_get('vertex_index', li)
    uv = np.stack([u[li], np.full(len(li), 0.5)], 1).astype(np.float32); uvl.foreach_set('uv', uv.ravel())
    g = np.linspace(0, 1, size); f = np.where(g < 0.5, 0.42 + 0.58 * g / 0.5, 1.0 + 0.22 * (g - 0.5) / 0.5)   # groove 0.62x .. bulge 1.12x
    img = np.array(base_rgb)[None, :] * f[:, None]; px = np.concatenate([np.tile(img[None], (4, 1, 1)), np.ones((4, size, 1))], -1)
    im = bpy.data.images.new('bare_shade', size, 4); im.pixels = px.astype(np.float32).ravel().tolist(); im.pack()
    mt = bpy.data.materials.new('m_bare_shade'); mt.use_nodes = True; t = mt.node_tree.nodes.new('ShaderNodeTexImage'); t.image = im
    t.extension = 'EXTEND'; mt.node_tree.links.new(t.outputs['Color'], mt.node_tree.nodes['Principled BSDF'].inputs['Base Color'])
    me.materials.clear(); me.materials.append(mt)
def smooth_key_deltas(o, G, zone=0.1, iters=12):
    """the base's build morphs (hulk/brawn inflate the upper arm only) leave a hard step at the elbow: smooth every shape key's delta
    over the elbow zone (welded across UV seams) so the upper arm tapers into the forearm"""
    me = o.data; kb = me.shape_keys.key_blocks; n = len(me.vertices)
    B = np.empty(n * 3, np.float32); kb[0].data.foreach_get('co', B); B = B.reshape(-1, 3)
    M = np.array(o.matrix_world, np.float32); Wv = B @ M[:3, :3].T + M[:3, 3]
    _, inv = np.unique(np.round(Wv * 2e3).astype(np.int64), axis=0, return_inverse=True); inv = inv.ravel(); ng = inv.max() + 1
    E = np.array([e.vertices[:] for e in me.edges]); Eg = np.unique(np.sort(inv[E], 1), axis=0); Eg = Eg[Eg[:, 0] != Eg[:, 1]]
    deg = np.maximum(np.bincount(Eg.ravel(), minlength=ng), 1).astype(np.float32)[:, None]
    Pg = np.zeros((ng, 3)); np.add.at(Pg, inv, Wv); Pg /= np.bincount(inv)[:, None]
    near = np.zeros(ng)
    for L in ('L', 'R'): near = np.maximum(near, np.clip(1 - np.linalg.norm(Pg - np.array(G['farm.' + L]), axis=1) / zone, 0, 1))
    for k in kb[1:]:
        C = np.empty(n * 3, np.float32); k.data.foreach_get('co', C); D = C.reshape(-1, 3) - B
        Dg = np.zeros((ng, 3)); np.add.at(Dg, inv, D); Dg /= np.bincount(inv)[:, None]
        for _ in range(iters):
            acc = np.zeros_like(Dg); np.add.at(acc, Eg[:, 0], Dg[Eg[:, 1]]); np.add.at(acc, Eg[:, 1], Dg[Eg[:, 0]]); Dg = Dg + near[:, None] * 0.8 * (acc / deg - Dg)
        k.data.foreach_set('co', (B + Dg[inv]).astype(np.float32).ravel())
    me.update()
FADE0 = 0.55
def arm_key_profile(o, G):
    """the base's hulk/brawn/barrel inflate the upper arm only and leave a hard step at the elbow: on heavy-arm parts the build morphs
    keep their shoulder/torso part but are faded out along the arm (t > .25); the arm's mass comes from arm_bulk's continuous profile"""
    me = o.data; kb = me.shape_keys.key_blocks; n = len(me.vertices)
    B = np.empty(n * 3, np.float32); kb[0].data.foreach_get('co', B); B = B.reshape(-1, 3); M = np.array(o.matrix_world, np.float32); Wv = B @ M[:3, :3].T + M[:3, 3]
    fade = np.zeros(n, np.float32)
    for L in ('L', 'R'):
        u, f = np.array(G['uarm.' + L], float), np.array(G['farm.' + L], float); d = f - u
        t = ((Wv - u) @ d) / (d @ d); aw = _vg(o, {'uarm.' + L, 'farm.' + L, 'hand.' + L})
        fade = np.maximum(fade, np.clip(aw, 0, 1) * np.clip((t - FADE0) / 0.3, 0, 1) * (Wv[:, 0] * np.sign(u[0]) > 0.02))
    _, inv = np.unique(np.round(Wv * 2e3).astype(np.int64), axis=0, return_inverse=True); inv = inv.ravel()
    fg = np.zeros(inv.max() + 1); np.add.at(fg, inv, fade); fade = (fg / np.bincount(inv))[inv]
    for k in kb[1:]:
        C = np.empty(n * 3, np.float32); k.data.foreach_get('co', C); D = C.reshape(-1, 3) - B
        k.data.foreach_set('co', (B + D * (1 - fade)[:, None]).astype(np.float32).ravel())
    me.update()
# ---------------------------------------------------------------- arm fit to the reference mesh (second pass on Julian's orc review)
def _morphed(o, W):
    kb = o.data.shape_keys.key_blocks; b0 = np.empty(len(kb[0].data) * 3, np.float32); kb[0].data.foreach_get('co', b0); acc = b0.copy()
    for k_, w_ in W.items():
        if k_ in kb: a_ = np.empty_like(b0); kb[k_].data.foreach_get('co', a_); acc += w_ * (a_ - b0)
    M = np.array(o.matrix_world, np.float32); return acc.reshape(-1, 3) @ M[:3, :3].T + M[:3, 3]
def _add_world_delta(o, D):
    M = np.array(o.matrix_world, np.float32); Dl = (D @ np.linalg.inv(M)[:3, :3].T).astype(np.float32)
    for kb in o.data.shape_keys.key_blocks:
        a = np.empty(len(kb.data) * 3, np.float32); kb.data.foreach_get('co', a); kb.data.foreach_set('co', (a.reshape(-1, 3) + Dl).ravel())
    o.data.update()
def arm_fit(P, Wm, ref, Qbody, rmax=2.9, log=None):
    """pull the bare arms / shoulders / traps (r_bare + r_skin hands) toward the reference mesh's arm profile (refprof.py), at equal arm
    length: per horizontal slice below the armpit the cross-section radius per angle bin is matched (as a ratio, so the build keeps its
    own surface detail and the game's topology + 19-bone weights); above the armpit the lateral shoulder extent and the trapezius top
    line are matched. Clothing pieces (shirt, coat, mail) follow the bare-skin displacement so nothing punches through. Displacement is
    computed on the race-built (morphed) body and added to every shape key."""
    import sys as _s; _s.path.insert(0, '/home/claude/blendws/art/tools'); import refprof as RP
    pcs = [k for k in ('bare', 'skin', 'shirt') if k in P]; Wd = {k: _morphed(P[k], Wm) for k in pcs}
    # landmarks as in refprof: shoulder top (highest point beyond 80% of the max shoulder width) and fingertip
    allb = np.concatenate([Wd[k] for k in ('bare', 'shirt') if k in Wd]); allb[:, 0] = np.abs(allb[:, 0])
    hz = Wd['skin'][_vg(P['skin'], {'hand.L', 'hand.R'}) > 0.5]; zft = hz[:, 2].min()
    Hs = Wd['skin'][:, 2].max(); U = allb[(allb[:, 2] > 0.68 * Hs) & (allb[:, 2] < 0.83 * Hs)]; xmax = U[:, 0].max(); zap = allb[allb[:, 0] > 0.8 * xmax, 2].max()
    Lb, Lr = zap - zft, ref['L']; ssep = (ref['zap'] - ref['zsep']) / Lr
    SR = ref['slices']; sr = np.array([x['s'] for x in SR])
    # the build's own cross-sections, from its arm-weighted skin vertices on the same s grid
    Aw = np.concatenate([Wd[k][_vg(P[k], {'uarm.L', 'uarm.R', 'farm.L', 'farm.R', 'hand.L', 'hand.R'}) > 0.5] for k in ('bare', 'skin')])
    Aw = Aw * [1, 1, 1]; Aw[:, 0] = np.abs(Aw[:, 0]); sA = (zap - Aw[:, 2]) / Lb; SB = []
    for x in SR:
        mm = np.abs(sA - x['s']) < 0.035
        if mm.sum() < 6: SB.append({'s': x['s'], 'cx': np.nan, 'cy': np.nan, 'r': [None] * 16}); continue
        A = Aw[mm]; c = A[:, :2].mean(0); d = A[:, :2] - c; ph = np.arctan2(d[:, 1], d[:, 0]); r = np.linalg.norm(d, axis=1); bb = ((ph + np.pi) / (2 * np.pi) * 16).astype(int) % 16
        SB.append({'s': x['s'], 'cx': float(c[0] / Lb), 'cy': float(c[1] / Lb), 'r': [float(np.percentile(r[bb == q], 90)) / Lb if (bb == q).sum() >= 1 else None for q in range(16)]})
    okb = [x for x in SB if not np.isnan(x['cx'])]; SB = okb; sb = np.array([x['s'] for x in SB])
    B = {'ext': [], 'top': []}
    for sv in np.arange(-0.2, ssep + 0.06, 0.02):
        mm = np.abs((zap - allb[:, 2]) / Lb - sv) < 0.015
        if mm.sum() > 3: B['ext'].append({'s': float(sv), 'x': float(allb[mm, 0].max() / Lb)})
    Tt = allb[allb[:, 2] > zap - 0.02]
    for xb in np.arange(0.0, 0.7, 0.02):
        mm = (Tt[:, 0] / Lb >= xb) & (Tt[:, 0] / Lb < xb + 0.02)
        if mm.sum() > 2: B['top'].append({'x': float(xb + 0.01), 'z': float((Tt[mm, 2].max() - zap) / Lb)})
    def rad(S, s_, phi_b):
        ss = np.array([x['s'] for x in S]); R = np.array([[np.nan if v is None else v for v in x['r']] for x in S])
        for jj in range(16):
            c = R[:, jj]; ok = ~np.isnan(c); R[:, jj] = np.interp(ss, ss[ok], c[ok]) if ok.any() else np.nanmean(R)
        for ii in range(len(ss)):   # angle gaps
            c = R[ii]; ok = ~np.isnan(c)
            if not ok.all(): R[ii] = np.interp(np.arange(16), np.arange(16)[ok], c[ok], period=16)
        i = np.clip(np.searchsorted(ss, s_), 1, len(ss) - 1); t = np.clip((s_ - ss[i - 1]) / np.maximum(ss[i] - ss[i - 1], 1e-6), 0, 1)
        return R[i - 1, phi_b] * (1 - t) + R[i, phi_b] * t
    cxr = lambda S, s_: np.interp(s_, [x['s'] for x in S], [x['cx'] for x in S]); cyr = lambda S, s_: np.interp(s_, [x['s'] for x in S], [x['cy'] for x in S])
    smax = min(sb.max(), sr.max())
    out = {}
    for k in pcs[:2]:
        W = Wd[k]; D = np.zeros_like(W); ax = np.abs(W[:, 0]); sg = np.sign(W[:, 0]) + (W[:, 0] == 0)
        aw = _vg(P[k], {'uarm.L', 'uarm.R', 'farm.L', 'farm.R', 'hand.L', 'hand.R'}) + 0.7 * _vg(P[k], {'clav.L', 'clav.R'})
        s = (zap - W[:, 2]) / Lb
        # arm below the armpit
        m = (aw > 0.05) & (s >= ssep - 0.04) & (ax > 0.06)
        sc_ = np.clip(s[m], 0, smax)
        cxb = cxr(SB, sc_) * Lb; cyb = cyr(SB, sc_) * Lb
        dx = ax[m] - cxb; dy = W[m, 1] - cyb; phi = np.arctan2(dy, dx); pb = ((phi + np.pi) / (2 * np.pi) * 16).astype(int) % 16
        kH = (Lr / (ref['H'] * 0.96)) / (Lb / Hs)   # radii compared at equal BODY height (the arm-length landmarks differ by pose; ref H includes ~4% hair)
        ratio = np.clip(rad(SR, sc_, pb) / np.maximum(rad(SB, sc_, pb), 1e-4) * kH, 0.85, rmax)
        if log is not None and k == 'bare':
            for q in np.arange(0.3, 1.0, 0.07):
                mq = np.abs(sc_ - q) < 0.035
                if mq.any(): log.setdefault('ratio', []).append((round(float(q), 2), round(float(np.median(ratio[mq])), 2), round(float(np.median(rad(SR, sc_[mq], pb[mq]))) * Lr, 3), round(float(np.median(rad(SB, sc_[mq], pb[mq]))) * Lb, 3), round(float(np.median(np.hypot(dx[mq], dy[mq]))), 3)))
        ratio = np.where(s[m] > smax, 1 + (ratio - 1) * np.clip(1 - (s[m] - smax) / 0.15, 0, 1), ratio)   # fade over the hand
        shift = np.clip((cxr(SR, sc_) - cxr(SB, sc_)) * Lb, -0.02, 0.05)
        wgt = np.clip(aw[m], 0, 1) * np.clip((s[m] - ssep + 0.04) / 0.08, 0, 1) * (1 - np.clip(_vg(P[k], {'hand.L', 'hand.R'})[m] * 1.5, 0, 1))   # hands: scaled whole by arm_bulk
        D[m, 0] = sg[m] * ((dx * ratio + shift) - dx) * wgt; D[m, 1] = (dy * ratio - dy) * wgt
        # shoulder above the armpit: lateral extent
        ebs = np.array([e['s'] for e in B['ext']]); ebx = np.array([e['x'] for e in B['ext']]); ers = np.array([e['s'] for e in ref['ext']]); erx = np.array([e['x'] for e in ref['ext']])
        if len(ebs) > 2 and len(ers) > 2:
            o_ = np.argsort(ebs); o2 = np.argsort(ers); mu = (s < ssep + 0.04) & (ax > 0.07) & (s > max(ebs.min(), ers.min()))
            Tb = np.interp(s[mu], ebs[o_], ebx[o_]) * Lb; Tr = np.interp(s[mu], ers[o2], erx[o2]) * Lb
            rr = np.clip((Tr - 0.07) / np.maximum(Tb - 0.07, 0.01), 0.9, 1.8); f_ = np.clip((ssep + 0.04 - s[mu]) / 0.08, 0, 1) * np.clip(aw[mu] + (ax[mu] > 0.12), 0, 1)
            D[mu, 0] += sg[mu] * (ax[mu] - 0.07) * (rr - 1) * f_
        # traps / shoulder top line
        tb = {round(t['x'], 2): t['z'] for t in B['top']}; tr = {round(t['x'], 2): t['z'] for t in ref['top']}
        xs = sorted(set(tb) & set(tr)); xs = [x for x in xs if x >= 0.22]
        if xs:
            lift = np.array([max(0.0, tr[x] - tb[x]) for x in xs]) * Lb; xl = ax / Lb
            L_ = np.interp(xl, xs, lift, left=0, right=0); ztop = zap + np.interp(xl, xs, [tb[x] for x in xs]) * Lb
            f_ = np.clip(1 - (ztop - W[:, 2]) / (0.12 * Lb), 0, 1) * (xl >= xs[0])
            D[:, 2] += np.minimum(L_, 0.06) * f_
        out[k] = D
    # smooth + weld the bare displacement, then clothing follows
    o = P['bare']; me = o.data; Wv = Wd['bare']; E = np.array([e.vertices[:] for e in me.edges]); n = len(Wv)
    _, inv = np.unique(np.round(Wv * 2e3).astype(np.int64), axis=0, return_inverse=True); inv = inv.ravel(); deg = np.maximum(np.bincount(E.ravel(), minlength=n), 1)[:, None]
    D = out['bare']
    for _ in range(6):
        acc = np.zeros_like(D); np.add.at(acc, E[:, 0], D[E[:, 1]]); np.add.at(acc, E[:, 1], D[E[:, 0]]); D = 0.4 * D + 0.6 * acc / deg
        Dg = np.zeros((inv.max() + 1, 3)); np.add.at(Dg, inv, D); D = Dg[inv] / np.bincount(inv)[inv][:, None]
    out['bare'] = D
    from scipy.spatial import cKDTree
    tree = cKDTree(Wv)
    Ws = Wd['skin']; d_, i_ = tree.query(Ws, k=3); bl = np.clip(1 - d_.min(1) / 0.03, 0, 1)[:, None]   # skin at the bare seam takes the bare displacement
    out['skin'] = out['skin'] * (1 - bl) + D[i_].mean(1) * bl
    for k in ('skin',): _add_world_delta(P[k], out[k])
    _add_world_delta(P['bare'], D)
    for k in ('shirt', 'coat', 'mail'):
        if k not in P: continue
        if k == 'shirt':   # sleeveless: follows only the torso/shoulder-top displacement (its armholes must not wrap the arm)
            awb = _vg(P['bare'], {'uarm.L', 'uarm.R', 'farm.L', 'farm.R'}); src = np.nonzero(awb < 0.5)[0]; t2 = cKDTree(Wv[src])
            Wc = _morphed(P[k], Wm); d, i = t2.query(Wc, k=6); i = src[i]
        else: Wc = _morphed(P[k], Wm); d, i = tree.query(Wc, k=6)
        w = np.exp(-(d / 0.04) ** 2); w = w / np.maximum(w.sum(1, keepdims=True), 1e-6) * np.clip(1.2 - d.min(1) / 0.1, 0, 1)[:, None]
        Dc = (D[i] * w[..., None]).sum(1); _add_world_delta(P[k], Dc * 1.08)
    if log is not None:
        log['L'] = (round(Lb, 3), round(Lr, 3)); log['ssep'] = round(float(ssep), 3); log['kH'] = round(float((Lr / (ref['H'] * 0.96)) / (Lb / Hs)), 3); log['Bext'] = [round(e['x'], 3) for e in B['ext']][:6]; log['Rext'] = [round(e['x'], 3) for e in ref['ext']][:6]; log['max_disp'] = float(np.linalg.norm(D, axis=1).max())
    return out
def face_tone(o):
    """median colour the race face actually shows: the r_skin texture (race overlay copy or the base atlas) sampled at the head's UVs"""
    mt = o.data.materials[0] if o.data.materials and o.data.materials[0].name != 'rc_slot' else bpy.data.materials['m_skin']
    img = next(n.image for n in mt.node_tree.nodes if n.type == 'TEX_IMAGE' and n.image and ('col' in n.image.name or 'race_skin' in n.image.name))
    m0 = bpy.data.materials['m_skin']; mp = next(n for n in m0.node_tree.nodes if n.type == 'MAPPING'); sc = np.array(mp.inputs['Scale'].default_value[:2]); lo = np.array(mp.inputs['Location'].default_value[:2])
    W, H = img.size; px = np.array(img.pixels[:], np.float32).reshape(H, W, 4)
    hw = _vg(o, {'head'}); me = o.data; uvl = me.uv_layers.active.data; li = np.empty(len(me.loops), np.int64); me.loops.foreach_get('vertex_index', li)
    uv = np.array([uvl[i].uv[:] for i in range(len(li))])[hw[li] > 0.9] * sc + lo
    xy = np.clip((uv * [W, H]).astype(int), 0, [W - 1, H - 1]); c = px[xy[:, 1], xy[:, 0], :3]
    return np.median(c, 0)
def fist_key(o, G, curl=2.1):
    """'fist' shape key on the hands (no finger bones in the 19-bone rig): fingers beyond the knuckle line curl toward the palm,
    the angle growing toward the tips"""
    me = o.data; kb = me.shape_keys.key_blocks; n = len(me.vertices); B = np.empty(n * 3, np.float32); kb[0].data.foreach_get('co', B); B = B.reshape(-1, 3)
    M = np.array(o.matrix_world, np.float32); Wv = B @ M[:3, :3].T + M[:3, 3]; Dn = np.zeros_like(Wv)
    for L in ('L', 'R'):
        hw = _vg(o, {'hand.' + L}); m = hw > 0.5
        if m.sum() < 20: continue
        h0 = np.array(G['hand.' + L], float); P = Wv[m]; far = P[np.argmax(np.linalg.norm(P - h0, axis=1))]; d = (far - h0) / np.linalg.norm(far - h0); Lh = np.linalg.norm(far - h0)
        C = P - P.mean(0); ev, evec = np.linalg.eigh(C.T @ C); nrm = evec[:, 0]; med = np.array([-np.sign(h0[0]), 0, 0])
        if nrm @ med < 0: nrm = -nrm   # palm faces the thigh
        ax = np.cross(d, nrm); ax /= np.linalg.norm(ax); u = (P - h0) @ d; uk = 0.45 * Lh
        th = curl * np.clip((u - uk) / (Lh - uk), 0, 1); piv = h0 + d * uk + nrm * 0.012
        R0 = P - piv; c, s_ = np.cos(th)[:, None], np.sin(th)[:, None]
        Rr = R0 * c + np.cross(ax, R0) * s_ + ax * (R0 @ ax)[:, None] * (1 - c)   # Rodrigues (rotate toward the palm)
        if ((Rr - R0) @ nrm).mean() < 0: Rr = R0 * c - np.cross(ax, R0) * s_ + ax * (R0 @ ax)[:, None] * (1 - c)
        Dn[np.nonzero(m)[0]] = (Rr - R0) * np.clip((hw[m] - 0.5) / 0.3, 0, 1)[:, None]
    k = o.shape_key_add(name='fist', from_mix=False); k.data.foreach_set('co', (B + Dn @ np.linalg.inv(M)[:3, :3].T).astype(np.float32).ravel()); k.value = 0
