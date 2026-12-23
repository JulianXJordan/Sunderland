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
