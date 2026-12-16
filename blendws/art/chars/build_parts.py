# RACE PARTS on the shared base (all-races plan). race_<rid>_<s>.glb holds the base's own head-carrying meshes reshaped for the race:
#   r_skin, r_eyes, r_hair, r_hairc : same topology + UVs as base h_* (the runtime keeps the instance's materials/textures), carrying
#        the base's 'heavy'/'slim' morphs, displaced by the race's face field (MakeHuman CC0 targets, head/neck region only)
#   r_x_* : rigid race extras (tusks ...), plain material
# and art/build/race_<rid>_<s>.rc.json (packed into the .glb.json): {"scale": {bone: rest-translation length ratio}, "hips": hip-height
# ratio, "morph": {heavy, slim}} -- the runtime moves the instance's bones by these (race proportions; no new skeleton).
# No hair or beard styles here (the hair agent ships those); r_hair/r_hairc only re-fit the base's fallback hair to the race head.
# usage: python3 build_parts.py highelf_m dwarf_f ...
import sys, os, json, math, numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy, bmesh, common as K, mh
from scipy.spatial import cKDTree
from mathutils import Vector
WS = '/home/claude/blendws'
def g(s): return 'female' if s == 'f' else 'male'
EARS = {'ears/l-ear-rot-backward': 0.6, 'ears/r-ear-rot-backward': 0.6, 'ears/l-ear-shape-pointed': 1.0, 'ears/r-ear-shape-pointed': 1.0, 'ears/l-ear-scale-vert-incr': 1.0, 'ears/r-ear-scale-vert-incr': 1.0,
        'ears/l-ear-scale-incr': 0.6, 'ears/r-ear-scale-incr': 0.6, 'ears/l-ear-wing-incr': 1.0, 'ears/r-ear-wing-incr': 1.0}
# face: head/face/ear targets (shape field) ; prop: height/limb targets (bone proportions only) ; build: default morph weights
RACES = {
    'highelf': dict(ear_amp=3.6, face=lambda s: dict(EARS, **{'cheek/l-cheek-bones-incr': 0.7, 'cheek/r-cheek-bones-incr': 0.7, 'nose/nose-scale-horiz-decr': 0.3, 'chin/chin-prominent-incr': 0.2,
                                                 'eyebrows/eyebrows-angle-up': 0.4, 'head/head-oval': 0.6}),
                    prop=lambda s: {'neck/neck-scale-vert-incr': 0.5, f'macrodetails/height/{g(s)}-young-averagemuscle-averageweight-maxheight': 0.6}, build={'slim': 0.55}, hair_len=4.2),
    'woodelf': dict(ear_amp=3.6, face=lambda s: dict(EARS, **{'cheek/l-cheek-bones-incr': 0.5, 'cheek/r-cheek-bones-incr': 0.5, 'nose/nose-point-up': 0.3, 'eyebrows/eyebrows-angle-up': 0.3,
                                                 'chin/chin-triangle': 0.4}), prop=lambda s: {f'macrodetails/height/{g(s)}-young-averagemuscle-averageweight-maxheight': 0.25}, build={'slim': 0.45}, hair_len=3.4, overlay='freckles'),
    'darkelf': dict(ear_amp=3.6, face=lambda s: dict(EARS, **{'cheek/l-cheek-bones-incr': 0.8, 'cheek/r-cheek-bones-incr': 0.8, 'cheek/l-cheek-volume-decr': 0.5, 'cheek/r-cheek-volume-decr': 0.5,
                                                 'eyebrows/eyebrows-angle-up': 0.6, 'nose/nose-scale-horiz-decr': 0.2, 'chin/chin-prominent-incr': 0.3}), prop=lambda s: {}, build={'slim': 0.5}, hair_len=4.0),
    'dwarf': dict(face=lambda s: {'nose/nose-scale-horiz-incr': 0.6, 'nose/nose-volume-incr': 0.7, 'nose/nose-point-width-incr': 0.5, 'eyebrows/eyebrows-trans-forward': 0.8,
                                  'head/head-square': 0.6, 'head/head-scale-horiz-incr': 0.3, 'neck/neck-scale-horiz-incr': 0.8},
                  prop=lambda s: {f'macrodetails/height/{g(s)}-young-averagemuscle-averageweight-minheight': 1.0, 'armslegs/l-upperleg-scale-vert-decr': 0.8, 'armslegs/r-upperleg-scale-vert-decr': 0.8,
                                  'armslegs/l-lowerleg-scale-vert-decr': 0.8, 'armslegs/r-lowerleg-scale-vert-decr': 0.8, 'neck/neck-scale-vert-decr': 0.6}, build={'barrel': 1.0, 'brawn': 0.3, 'heavy': 0.5}, hair_len=1.15),
    'orc': dict(face=lambda s: {'head/head-square': 0.8, 'chin/chin-width-incr': 0.9, 'chin/chin-prominent-incr': 0.4, 'eyebrows/eyebrows-trans-forward': 1.0, 'eyebrows/eyebrows-angle-down': 0.6,
                                'nose/nose-width1-incr': 0.7, 'nose/nose-flaring-incr': 0.7, 'nose/nose-scale-horiz-incr': 0.6, 'nose/nose-point-width-incr': 0.6, 'nose/nose-trans-up': 0.3,
                                'mouth/mouth-scale-horiz-incr': 0.4, 'mouth/mouth-lowerlip-volume-incr': 0.5, 'neck/neck-scale-horiz-incr': 1.0, 'ears/l-ear-shape-pointed': 0.8,
                                'ears/r-ear-shape-pointed': 0.8, 'forehead/forehead-nubian-incr': 0.5},
                prop=lambda s: {f'macrodetails/height/{g(s)}-young-averagemuscle-averageweight-maxheight': 0.4, 'neck/neck-scale-vert-decr': 0.4}, extras=['tusks', 'topknot'],
                build={'brawn': 0.75, 'heavy': 0.35}, build_f={'brawn': 0.5, 'heavy': 0.3}, hair='undercut', overlay='scars'),
    'halfling': dict(face=lambda s: {'head/head-round': 0.6, 'head/head-scale-horiz-incr': 0.2, 'cheek/l-cheek-volume-incr': 0.5, 'cheek/r-cheek-volume-incr': 0.5, 'nose/nose-point-up': 0.4,
                                     'nose/nose-scale-vert-decr': 0.3, 'ears/l-ear-shape-pointed': 0.45, 'ears/r-ear-shape-pointed': 0.45, 'ears/l-ear-scale-incr': 0.4, 'ears/r-ear-scale-incr': 0.4},
                     prop=lambda s: {f'macrodetails/height/{g(s)}-young-averagemuscle-averageweight-minheight': 1.0, 'armslegs/l-lowerleg-scale-vert-decr': 0.3,
                                     'armslegs/r-lowerleg-scale-vert-decr': 0.3}, build={'heavy': 0.5}, hair_len=0.6, feet=1),
}
KEEP = ('skin', 'eyes', 'hair', 'hairc')   # (feet are a base piece: barefoot races just show h_feet)
def slot_mat():
    mt = bpy.data.materials.get('rc_slot')
    if mt: return mt
    mt = bpy.data.materials.new('rc_slot'); mt.use_nodes = True; nt = mt.node_tree
    im = bpy.data.images.new('rc_slot', 4, 4); im.pixels = [0.5] * 64
    t = nt.nodes.new('ShaderNodeTexImage'); t.image = im; nt.links.new(t.outputs['Color'], nt.nodes['Principled BSDF'].inputs['Base Color'])
    return mt
def tusks(mc, names_obj):
    bm = bmesh.new()
    for sx in (-1, 1):
        base = Vector((mc[0] + sx * 0.02, mc[1] - 0.006, mc[2] - 0.02)); tip = base + Vector((sx * 0.006, 0.014, 0.042))
        r = bmesh.ops.create_cone(bm, cap_ends=True, segments=8, radius1=0.0085, radius2=0.0015, depth=(tip - base).length)
        rot = (tip - base).to_track_quat('Z', 'Y').to_matrix().to_4x4(); bmesh.ops.transform(bm, matrix=rot, verts=r['verts'])
        bmesh.ops.translate(bm, verts=r['verts'], vec=(base + tip) / 2)
    me = bpy.data.meshes.new('r_x_tusks'); bm.to_mesh(me); bm.free(); o = bpy.data.objects.new('r_x_tusks', me); bpy.context.scene.collection.objects.link(o)
    mt = bpy.data.materials.new('m_tusk'); mt.use_nodes = True; b = mt.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value = (0.78, 0.72, 0.56, 1); b.inputs['Roughness'].default_value = 0.45
    me.materials.append(mt)
    for n in names_obj: o.vertex_groups.new(name=n)
    o.vertex_groups['head'].add(list(range(len(me.vertices))), 1.0, 'REPLACE')
    for p in me.polygons: p.use_smooth = True
    return o
def bmesh_boundary_hops(o, n):
    """hops from the open boundary (0 at the edge) for every vertex, capped at n"""
    bm = bmesh.new(); bm.from_mesh(o.data); bm.verts.ensure_lookup_table(); hop = np.full(len(bm.verts), n, np.int32)
    fr = [v.index for v in bm.verts if v.is_boundary]
    for i in fr: hop[i] = 0
    k = 0
    while fr and k < n:
        k += 1; nx = []
        for i in fr:
            for e in bm.verts[i].link_edges:
                j = e.other_vert(bm.verts[i]).index
                if hop[j] > k: hop[j] = k; nx.append(j)
        fr = nx
    bm.free(); return hop
def set_shape(o, fn):
    """apply fn(world-space verts) -> new world verts to every shape key (the same displacement on each)"""
    M = np.array(o.matrix_world, np.float32); Mi = np.linalg.inv(M); W0 = K.world_verts(o); Dl = (fn(W0) - W0) @ Mi[:3, :3].T
    for kb in o.data.shape_keys.key_blocks:
        a = np.empty(len(kb.data) * 3, np.float32); kb.data.foreach_get('co', a); kb.data.foreach_set('co', (a.reshape(-1, 3) + Dl).ravel())
    o.data.update()
def fit_hair(P, Qf, body, bt, hz, R, G):
    """fallback hair per race (until the hair agent's parts land): the cap's open edge lies flat on the skin (no visible rim across the
    forehead); cards are lengthened / shortened below the ears, kept off the body, and moved behind long elf ears"""
    if 'hair' in P:
        hop = bmesh_boundary_hops(P['hair'], 2); t = np.clip(hop / 2.0, 0, 1)[:, None]
        Wc = K.world_verts(P['hair']); front = (Wc[:, 1] > Wc[:, 1].mean())[:, None]   # only the forehead rim lies flat; the crown keeps its volume
        def flat(W):
            d, i = bt.query(W); S = Qf[body][i]; f = np.where(front, 0.3 + 0.7 * t, 1.0); return S + (W - S) * f
        set_shape(P['hair'], flat)
    if 'hairc' in P and R.get('hair_len', 1.0) != 1.0:
        L = R['hair_len']; zt = hz + (0.08 if L > 1 else 0.02)
        def stretch(W):
            W = W.copy(); m = W[:, 2] < zt; W[m, 2] = zt - (zt - W[m, 2]) * L
            if L > 1:   # long hair falls behind the shoulders: keep it 2.5 cm off the body, drift it back a little
                low = m & (W[:, 2] < hz - 0.12); W[low, 1] -= 0.04 * np.clip((hz - 0.12 - W[low, 2]) / 0.3, 0, 1)
                d, i = bt.query(W); S = Qf[body][i]; v = W - S; n = np.linalg.norm(v, axis=1, keepdims=True) + 1e-6
                near = (d < 0.025) & (W[:, 2] < hz - 0.05); W[near] = S[near] + v[near] / n[near] * 0.025
            return W
        set_shape(P['hairc'], stretch)
    if R.get('ear_amp') and 'hairc' in P:   # elf ears stand clear of the hair: cards around each ear go behind it
        T = mh.targets()
        for sd, sg in (('l', -1), ('r', 1)):
            ei = T['targets/ears/%s-ear-shape-pointed.index' % sd].astype(np.int64); E = Qf[ei]; c = E.mean(0); r = float(np.linalg.norm(E - c, axis=1).max()) + 0.02
            def tuck(W, c=c, r=r):
                W = W.copy(); dd = np.linalg.norm((W - c)[:, [0, 2]], axis=1); m = (dd < r) & (W[:, 1] > c[1] - 0.05)
                W[m, 1] = c[1] - 0.05 - 0.01 * np.random.default_rng(1).random(m.sum()); return W
            set_shape(P['hairc'], tuck)
def topknot(cap, like):
    """orc topknot: a bound knot of hair on the crown (rigid to the head); uses the cap material"""
    V = K.world_verts(cap); top = V[np.argmax(V[:, 2])]; bm = bmesh.new()
    for k, (dz, r) in enumerate(((0.03, 0.035), (0.075, 0.03), (0.11, 0.022))):
        g_ = bmesh.ops.create_uvsphere(bm, u_segments=10, v_segments=7, radius=r); bmesh.ops.translate(bm, verts=g_['verts'], vec=Vector((top[0], top[1] - 0.02 - 0.01 * k, top[2] + dz - 0.01)))
    me = bpy.data.meshes.new('r_x_topknot'); bm.to_mesh(me); bm.free(); o = bpy.data.objects.new('r_x_topknot', me); bpy.context.scene.collection.objects.link(o)
    me.materials.append(slot_mat())
    for n in [g_.name for g_ in like.vertex_groups]: o.vertex_groups.new(name=n)
    o.vertex_groups['head'].add(list(range(len(me.vertices))), 1.0, 'REPLACE')
    for p in me.polygons: p.use_smooth = True
    return o
def overlay_skin(o, kind, Qf, G):
    """race skin marks painted into a copy of the base skin atlas over the face: wood-elf freckles, orc scars. The copy keeps the base
    material's UV mapping (the packed files carry a texture transform), and becomes r_skin's own material (runtime swaps in its map)"""
    mt0 = bpy.data.materials['m_skin']; img0 = next(n.image for n in mt0.node_tree.nodes if n.type == 'TEX_IMAGE' and 'col' in n.image.name)
    mp = next(n for n in mt0.node_tree.nodes if n.type == 'MAPPING'); sc = np.array(mp.inputs['Scale'].default_value[:2]); lo = np.array(mp.inputs['Location'].default_value[:2])
    Wd, Ht = img0.size; px = np.array(img0.pixels[:], np.float32).reshape(Ht, Wd, 4)
    me = o.data; uvl = me.uv_layers.active.data; Wv = K.world_verts(o)
    J = mh.skel()['joints']; Vb = Qf
    eye = [Vb[J['eye.%s____head' % sd]].mean(0) for sd in ('L', 'R') if 'eye.%s____head' % sd in J]
    ec = np.mean(eye, 0) if eye else np.array([0, 0.1, G['head'][2] + 0.07], np.float32)
    rng = np.random.default_rng(11 if kind == 'freckles' else 12)
    if kind == 'freckles':
        spots = [ec + np.array([rng.uniform(-0.06, 0.06), 0.02, rng.uniform(-0.05, 0.0)], np.float32) for _ in range(90)]
    else:   # three scars: across the brow, down a cheek, over the nose bridge
        lines = [(ec + [-0.05, 0.03, 0.03], ec + [0.01, 0.04, -0.01]), (ec + [0.045, 0.03, -0.0], ec + [0.06, 0.02, -0.07]), (ec + [-0.02, 0.05, 0.0], ec + [0.025, 0.05, -0.035])]
    for poly in me.polygons:
        lis = list(poly.loop_indices)
        for a_, b_, c_ in ((lis[0], lis[i], lis[i + 1]) for i in range(1, len(lis) - 1)):
            ids = [me.loops[l].vertex_index for l in (a_, b_, c_)]; P3 = Wv[ids]
            if P3[:, 2].min() < ec[2] - 0.12 or P3[:, 1].max() < ec[1] - 0.06: continue   # the face only
            UV = np.array([uvl[l].uv[:] for l in (a_, b_, c_)]) * sc + lo; X = UV * [Wd, Ht]
            x0, y0 = np.floor(X.min(0)).astype(int); x1, y1 = np.ceil(X.max(0)).astype(int)
            if x1 - x0 > 60 or y1 - y0 > 60: continue
            ys, xs = np.mgrid[max(0, y0):min(Ht, y1 + 1), max(0, x0):min(Wd, x1 + 1)]; pts = np.stack([xs + 0.5, ys + 0.5], -1).reshape(-1, 2)
            T = np.array([[X[1, 0] - X[0, 0], X[2, 0] - X[0, 0]], [X[1, 1] - X[0, 1], X[2, 1] - X[0, 1]]])
            if abs(np.linalg.det(T)) < 1e-9: continue
            bc = (np.linalg.inv(T) @ (pts - X[0]).T).T; w = np.c_[1 - bc.sum(1), bc]; inside = (w >= -0.02).all(1)
            if not inside.any(): continue
            Pp = w[inside] @ P3; yy = ys.reshape(-1)[inside]; xx = xs.reshape(-1)[inside]
            if kind == 'freckles':
                d = np.min(np.stack([np.linalg.norm(Pp - s_, axis=1) for s_ in spots]), 0); a = np.clip(1 - d / 0.0022, 0, 1) * 0.45
                px[yy, xx, :3] = px[yy, xx, :3] * (1 - a[:, None]) + np.array([0.42, 0.24, 0.14]) * a[:, None]
            else:
                a = np.zeros(len(Pp))
                for p0, p1 in lines:
                    p0 = np.asarray(p0, np.float32); p1 = np.asarray(p1, np.float32); dv = p1 - p0; t = np.clip(((Pp - p0) @ dv) / (dv @ dv), 0, 1)
                    d = np.linalg.norm(Pp - (p0 + t[:, None] * dv), axis=1); a = np.maximum(a, np.clip(1 - d / 0.0028, 0, 1))
                px[yy, xx, :3] = px[yy, xx, :3] * (1 - 0.6 * a[:, None]) + np.array([0.35, 0.16, 0.14]) * 0.6 * a[:, None]
    img = bpy.data.images.new('race_skin_' + kind, Wd, Ht); img.pixels = px.ravel().tolist(); img.pack()
    mt = mt0.copy(); mt.name = 'm_skin_race'
    for n in mt.node_tree.nodes:
        if n.type == 'TEX_IMAGE' and 'col' in n.image.name: n.image = img
    me.materials.clear(); me.materials.append(mt)
def build(rid, s):
    R = RACES[rid]; name = 'race_%s_%s' % (rid, s)
    bpy.ops.wm.open_mainfile(filepath='%s/art/build/base_%s.blend' % (WS, s))
    arm = next(o for o in bpy.data.objects if o.type == 'ARMATURE'); G = K.bone_heads(arm)
    P = {o.name[2:]: o for o in bpy.data.objects if o.type == 'MESH'}
    for k, o in list(P.items()):
        if k not in KEEP: bpy.data.objects.remove(o, do_unlink=True); del P[k]
    bm = K.FEMALE if s == 'f' else K.RUGGED; _, body = mh.base_obj(); W = mh.weights()
    V0 = mh.morph(bm); Vf = mh.morph(dict(bm, **R['face'](s)))
    Q0 = mh.pose_to(V0, G)[body]; D = mh.pose_to(Vf, G, Vref=V0)[body] - Q0
    if R.get('ear_amp'):   # the MakeHuman ear targets are subtle: exaggerate the ear region for elves so the points read at game distance
        T = mh.targets(); ei = np.unique(np.concatenate([T['targets/ears/%s-ear-%s.index' % (sd, k)] for sd in ('l', 'r') for k in ('shape-pointed', 'scale-vert-incr', 'wing-incr')]).astype(np.int64))
        Vfx = Vf.copy(); Vfx[ei] = V0[ei] + (Vf[ei] - V0[ei]) * R['ear_amp']; D = mh.pose_to(Vfx, G, Vref=V0)[body] - Q0
    hw = (W[:, mh.NAMES.index('head')] + W[:, mh.NAMES.index('neck')] * 0.5)[body]; D *= np.clip(hw * 1.5, 0, 1)[:, None]   # head/face/ears only
    tree = cKDTree(Q0)
    for k, o in P.items():
        M = np.array(o.matrix_world, np.float32); Mi = np.linalg.inv(M); Wv = K.world_verts(o)
        d, i = tree.query(Wv, k=4); w = 1.0 / (d + 1e-4); w /= w.sum(1, keepdims=True); Dv = (D[i] * w[..., None]).sum(1); Dl = Dv @ Mi[:3, :3].T
        for kb in o.data.shape_keys.key_blocks:
            a = np.empty(len(kb.data) * 3, np.float32); kb.data.foreach_get('co', a); kb.data.foreach_set('co', (a.reshape(-1, 3) + Dl).ravel())
        o.data.update(); o.name = 'r_' + k; o.data.name = 'r_' + k
        if k == 'skin' and R.get('overlay'): pass   # keeps m_skin until overlay_skin swaps in the race copy
        else: o.data.materials.clear(); o.data.materials.append(slot_mat())   # the runtime swaps in the base instance's material (a textured
                                                                        # stand-in keeps the exporter writing the UVs)
    objs = list(P.values())
    Qf = mh.pose_to(Vf, G, Vref=V0); hz = float(G['head'][2]); bt = cKDTree(Qf[body])
    ec = [Qf[mh.skel()['joints']['eye.%s____head' % sd]].mean(0) if 'eye.%s____head' % sd in mh.skel()['joints'] else None for sd in ('L', 'R')]
    fit_hair(P, Qf, body, bt, hz, R, G)
    if R.get('overlay'): overlay_skin(P['skin'], R['overlay'], Qf, G)
    if 'topknot' in R.get('extras', ()):
        tk = topknot(P['hair'], objs[0]); tk.parent = arm; mm = tk.modifiers.new('arm', 'ARMATURE'); mm.object = arm; objs.append(tk)
    if 'tusks' in R.get('extras', ()):
        mc = mh.to_bl(np.stack([mh.joint(Vf, j) for j in ('oris01', 'oris05', 'oris03.L', 'oris03.R')]).mean(0)[None])[0]
        mc = mh.pose_to(Vf, G, Vref=V0)[body][np.argmin(np.linalg.norm(mh.to_bl(Vf[body]) - mc, axis=1))]   # the race mouth, posed
        t = tusks(mc, [g_.name for g_ in objs[0].vertex_groups]); t.parent = arm; mm = t.modifiers.new('arm', 'ARMATURE'); mm.object = arm; objs.append(t)
    # proportions: ratio of every bone's rest translation length (race / base), from the race's height/limb targets
    Vp = mh.morph(dict(bm, **R['prop'](s))); J0 = mh.joints_bl(V0); Jp = mh.joints_bl(Vp)
    sc = {}
    for n in mh.NAMES:
        p = mh.PARENT[n]
        if p: a, b = np.linalg.norm(J0[n] - J0[p]), np.linalg.norm(Jp[n] - Jp[p]); sc[n] = round(float(b / a), 4) if a > 1e-4 else 1.0
    hip = float((Jp['hips'][2] - (Jp['foot.L'][2] + Jp['foot.R'][2]) / 2) / (J0['hips'][2] - (J0['foot.L'][2] + J0['foot.R'][2]) / 2))
    # proportions only: the runtime already sizes the whole figure to the game's race height, so divide out the overall height change
    H = float((Jp['head'][2] - (Jp['foot.L'][2] + Jp['foot.R'][2]) / 2) / (J0['head'][2] - (J0['foot.L'][2] + J0['foot.R'][2]) / 2))
    lat = ('clav.L', 'clav.R', 'uarm.L', 'uarm.R', 'thigh.L', 'thigh.R')   # sideways offsets: the meshes do not widen with them, keep small
    sc = {k: round(min(1.12, max(0.92, v / H)) if k in lat else min(1.2, max(0.8, v / H)), 4) for k, v in sc.items()}; hip = min(1.2, max(0.8, hip / H))
    json.dump({'scale': sc, 'hips': round(hip, 4), 'height': round(H, 4), 'morph': R.get('build_f', R.get('build', {})) if s == 'f' else R.get('build', {}), 'hair': R.get('hair', ''), 'feet': R.get('feet', 0)}, open('%s/art/build/%s.rc.json' % (WS, name), 'w'))
    p = K.export('%s/game_assets/chars/%s.glb' % (WS, name), objs, arm)
    print('[part] exported', p, os.path.getsize(p), 'hips', round(hip, 3), 'legs', sc['shin.L'], sc['foot.L'])
if __name__ == '__main__':
    for a in sys.argv[1:]:
        rid, s = a.rsplit('_', 1); build(rid, s)
