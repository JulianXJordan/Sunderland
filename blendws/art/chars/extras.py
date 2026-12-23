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
    if mat: me.materials.append(mat)
    for n in groups: o.vertex_groups.new(name=n)
    o.vertex_groups[bone].add(list(range(len(me.vertices))), 1.0, 'REPLACE')
    for p in me.polygons: p.use_smooth = True
    ul = me.uv_layers.new(name='UVMap')
    for l in ul.data: l.uv = uv or SKIN_UV
    return o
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
    c = np.array([0, H['hc'][1], e[2] + 0.06 * k]); ry = H['ry'] * 1.06; rx = H['rx'] * 1.06; n = 28
    P = [c + np.array([rx * math.sin(a), ry * math.cos(a), 0.0]) for a in np.linspace(0, 2 * math.pi, n)]
    o.append(sweep('r_x_strap', P, np.full(n, 0.006), np.full(n, 0.013), seg=4, mat=lt, groups=groups))
    for sx in (-1, 1):
        b = np.array([sx * 0.032, c[1] + ry * 0.93, c[2] + 0.005]); P = [b, b + np.array([0, 0.022, 0.006])]
        o.append(sweep('r_x_gog' + ('L' if sx < 0 else 'R'), P, [0.022, 0.02], seg=10, mat=br, groups=groups))
        o.append(sweep('r_x_lens' + ('L' if sx < 0 else 'R'), [b + np.array([0, 0.022, 0.006]), b + np.array([0, 0.025, 0.007])], [0.017, 0.014], seg=10, mat=gl, groups=groups))
    return o
# ---------------------------------------------------------------- shape fields on the race skin (world verts -> new verts)
def snout_field(H, L=0.085):
    e = H['eye']; ex = abs(H['ear'][0]) * 0 + 0.032
    def f(W):
        x, y, z = W[:, 0], W[:, 1], W[:, 2]; dz = z - e[2]
        fy = np.clip((y - (e[1] - 0.045)) / 0.07, 0, 1)
        top = np.where(np.abs(x) < 0.02, 0.02, -0.02)   # the nose ridge rises to the brow; the eyes stay clear at the sides
        band = np.clip((top - dz) / 0.03, 0, 1) * np.clip((dz + 0.125) / 0.04, 0, 1)
        de = np.minimum(np.hypot(x - ex, dz), np.hypot(x + ex, dz)); band *= np.clip((de - 0.02) / 0.02, 0, 1)   # eyes and lids untouched
        g = fy * band; Wn = W.copy()
        Wn[:, 1] += L * g; Wn[:, 0] *= 1 - 0.32 * g * fy; Wn[:, 2] += 0.014 * g * np.clip((dz + 0.04) / 0.04, -1, 1)   # muzzle out, tapering, flat top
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
        P = bez([b, b + np.array([sx * 0.04, 0.005, -0.012]) * k, b + np.array([sx * 0.07, 0.01, -0.06]) * k, b + np.array([sx * 0.08, 0.015, -0.12]) * k], 12)
        t = np.linspace(0, 1, 12); wa = (0.034 * np.sin(np.clip(t * 1.0 + 0.2, 0, 1) * math.pi) ** 0.7 + 0.006) * k
        o.append(sweep('r_x_sk_ear' + ('L' if sx < 0 else 'R'), P, wa, np.full(12, 0.007 * k) * (1 - 0.5 * t), seg=8, roll=math.pi / 2, groups=groups))
    return o
