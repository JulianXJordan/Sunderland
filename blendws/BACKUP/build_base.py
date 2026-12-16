# SHARED BASES (all-races plan): base_<s>.glb = the shipped human_<s> body, rig, clothing, textures, fallback hair, plus build
# morph targets 'heavy' and 'slim' on every piece (MakeHuman CC0 weight targets, carried from the body to every piece by inverse-
# distance weighting of the nearest body vertices, so clothes follow the body). Also saves art/build/base_<s>.blend for build_parts.py.
# usage: python3 build_base.py m f
import sys, os, numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy, common as K, mh
from scipy.spatial import cKDTree
WS = '/home/claude/blendws'
def swap(m, frm, to):
    o = {}
    for k, v in m.items(): o[k.replace(frm, to)] = o.get(k.replace(frm, to), 0) + v
    return o
def idw(tree, P, F, k=4):
    d, i = tree.query(P, k=k); w = 1.0 / (d + 1e-4); w /= w.sum(1, keepdims=True); return (F[i] * w[..., None]).sum(1)
def skin_patch(mt):
    """a plain, low-variance patch of the skin atlas (texel mean ~ the atlas skin median): body pieces without their own skin UVs map
    into it, so they share m_skin itself (same texture, tint, roughness, normal map) with the head and hands"""
    img = next(n.image for n in mt.node_tree.nodes if n.type == 'TEX_IMAGE' and 'col' in n.image.name); Wd, Ht = img.size
    a = np.array(img.pixels[:], np.float32).reshape(Ht, Wd, 4)[..., :3]; S = 40; best = None
    for y in range(0, Ht - S, 8):
        for x in range(0, Wd - S, 8):
            w = a[y:y + S, x:x + S]
            if (w.sum(2) < 1.2).any(): continue
            m = w.reshape(-1, 3).mean(0)
            if m[0] / max(m[2], 1e-3) < 1.5: continue
            sc = float(w.std(0).sum())
            if best is None or sc < best[0]: best = (sc, x, y)
    mp = next(n for n in mt.node_tree.nodes if n.type == 'MAPPING')
    sc = np.array(mp.inputs['Scale'].default_value[:2]); lo = np.array(mp.inputs['Location'].default_value[:2])
    _, x, y = best; print('[base] skin patch', x, y)
    return (np.array([x + 6, y + 6]) / [Wd, Ht], np.array([x + S - 6, y + S - 6]) / [Wd, Ht], sc, lo)   # (t0, t1) in blender image space
def body_piece(name, V0, G, arm, s, keep_v, faces_target, shrink, mt, patch, torso_extra=None):
    """a skin-bearing piece cut from the MakeHuman body (posed into this rest), pulled `shrink` m inside so clothes cover it, UV-mapped
    into the plain skin patch and given m_skin itself (one material for every skin mesh)"""
    import bmesh
    W = mh.weights(); Q = mh.pose_to(V0, G)
    keep = [f for f in mh.FACES if all(keep_v[v] for v in f)]
    used = sorted({v for f in keep for v in f}); ix = {v: i for i, v in enumerate(used)}
    me = bpy.data.meshes.new(name); me.from_pydata([tuple(Q[v]) for v in used], [], [[ix[v] for v in f] for f in keep]); me.update()
    o = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(o); o.parent = arm
    for i, n in enumerate(mh.NAMES):
        g = o.vertex_groups.new(name=n); w = W[used, i]
        for k in np.nonzero(w > 1e-3)[0]: g.add([int(k)], float(w[k]), 'REPLACE')
    mm = o.modifiers.new('arm', 'ARMATURE'); mm.object = arm
    for p in me.polygons: p.use_smooth = True
    bpy.context.view_layer.objects.active = o
    if faces_target < len(keep):
        dm = o.modifiers.new('dec', 'DECIMATE'); dm.ratio = faces_target / (2 * len(keep))
        bpy.ops.object.modifier_move_to_index(modifier='dec', index=0); bpy.ops.object.modifier_apply(modifier='dec')
    me = o.data; me.update()
    if shrink:
        co = np.empty(len(me.vertices) * 3, np.float32); me.vertices.foreach_get('co', co); nr = np.empty_like(co); me.vertices.foreach_get('normal', nr)
        sh = np.full(len(me.vertices), shrink, np.float32)
        if torso_extra:   # torso verts (between the shoulders) sit deeper, so a close shirt or bodice never shows skin through
            Gx, ex = torso_extra; X = co.reshape(-1, 3); sh += ex * np.clip(1 - (np.abs(X[:, 0]) - 0.12) / 0.05, 0, 1)   # local == world here (rig at origin)
        me.vertices.foreach_set('co', (co.reshape(-1, 3) - nr.reshape(-1, 3) * sh[:, None]).ravel()); me.update()
    t0, t1, sc, lo = patch; Wv = K.world_verts(o); bb0, bb1 = Wv.min(0), Wv.max(0)
    uv = me.uv_layers.new(name='UVMap'); a = np.empty(len(me.loops), np.int64); me.loops.foreach_get('vertex_index', a)
    P2 = Wv[a]; tt = np.stack([(P2[:, 0] - bb0[0]) / max(1e-4, bb1[0] - bb0[0]), (P2[:, 2] - bb0[2]) / max(1e-4, bb1[2] - bb0[2])], 1)
    T = t0 + tt * (t1 - t0); UV = (T - lo) / sc; uv.data.foreach_set('uv', UV.astype(np.float32).ravel())
    me.materials.clear(); me.materials.append(mt)
    print('[base]', name, 'faces', len(me.polygons)); return o
def body_pieces(V0, G, arm, s, mt):
    W = mh.weights(); Q = mh.pose_to(V0, G); N = {n: i for i, n in enumerate(mh.NAMES)}; patch = skin_patch(mt)
    dom = np.argmax(W, 1); col = lambda *ns: np.isin(dom, [N[n] for n in ns])
    hand = W[:, N['hand.L']] + W[:, N['hand.R']]
    # arms, shoulders and the upper chest / back round the collar and armholes (the rest of the torso stays hidden under every outfit)
    upper = col('clav.L', 'clav.R', 'uarm.L', 'uarm.R', 'farm.L', 'farm.R', 'neck') | (col('chest', 'spine') & (Q[:, 2] > G['uarm.L'][2] - 0.13))
    upper &= (hand < 0.6) & (Q[:, 2] < G['head'][2] - 0.03)
    bare = body_piece('h_bare', V0, G, arm, s, upper, 2200, 0.004, mt, patch, torso_extra=(G, 0.004))   # torso + arms: bare under a sleeveless tunic
    knee = min(G['shin.L'][2], G['shin.R'][2]) + 0.06
    legs = col('foot.L', 'foot.R', 'shin.L', 'shin.R') & (Q[:, 2] < knee)
    feet = body_piece('h_feet', V0, G, arm, s, legs, 1100, 0.003, mt, patch)   # bare feet + shins (hidden unless the race is barefoot)
    return bare, feet
def sleeveless(o):
    """cut the sleeves off the shipped shirt (faces whose vertices hang on the arm bones): the sheets' sleeveless linen tunic"""
    import bmesh
    names = {g.index: g.name for g in o.vertex_groups}; arm_w = np.zeros(len(o.data.vertices), np.float32)
    for v in o.data.vertices:
        for g in v.groups:
            if names[g.group].split('.')[0] in ('uarm', 'farm', 'hand'): arm_w[v.index] += g.weight
    bm = bmesh.new(); bm.from_mesh(o.data); bm.faces.ensure_lookup_table()
    kill = [f for f in bm.faces if np.mean([arm_w[v.index] for v in f.verts]) > 0.45]
    bmesh.ops.delete(bm, geom=kill, context='FACES'); bm.to_mesh(o.data); bm.free(); o.data.update(); print('[base] sleeve faces removed', len(kill))
def build(s):
    K.reset(); arm, P = K.import_glb('%s/art/build/src/human_%s.glb' % (WS, s)); G = K.bone_heads(arm)
    if s == 'm' and 'hair' in P and 'eyes' in P:   # the shipped male h_hair has the beard merged in; bases serve other races: no beard (hair agent)
        import bmesh
        ez = K.world_verts(P['eyes'])[:, 2].mean(); hy = K.world_verts(P['hair'])[:, 1].mean()
        o = P['hair']; M = np.array(o.matrix_world, np.float32); bmh = bmesh.new(); bmh.from_mesh(o.data); bmh.faces.ensure_lookup_table()
        kill = []
        for f in bmh.faces:
            c = M[:3, :3] @ np.array(f.calc_center_median(), np.float32) + M[:3, 3]
            if c[2] < ez - 0.03 and c[1] > hy - 0.01: kill.append(f)
        print('[base] beard faces removed', len(kill))
        bmesh.ops.delete(bmh, geom=kill, context='FACES'); bmh.to_mesh(o.data); bmh.free(); o.data.update()
    bm = K.FEMALE if s == 'f' else K.RUGGED; _, body = mh.base_obj()
    V0 = mh.morph(bm); Q0 = mh.pose_to(V0, G)[body]; tree = cKDTree(Q0)
    F = {}
    for key, frm, to in (('heavy', 'averageweight', 'maxweight'), ('slim', 'averageweight', 'minweight')):
        Vk = mh.morph(swap(bm, frm, to)); F[key] = mh.pose_to(Vk, G, Vref=V0)[body] - Q0
    sx = 'female' if s == 'f' else 'male'
    mus = {k.replace('averagemuscle', 'maxmuscle').replace('averageweight', 'maxweight'): v for k, v in swap(bm, 'maxmuscle-averageweight', 'averagemuscle-averageweight').items()}
    for key, extra in (('brawn', {'torso/torso-vshape-incr': 1.0, 'torso/torso-muscle-pectoral-incr': 1.0, 'torso/torso-muscle-dorsi-incr': 1.0, 'torso/torso-scale-horiz-incr': 0.6,
                                   'neck/neck-scale-horiz-incr': 1.0, 'neck/neck-scale-depth-incr': 1.0, 'neck/neck-back-scale-depth-incr': 1.0,
                                   **{f'armslegs/{sd}-{k}': v for sd in ('l', 'r') for k, v in (('upperarm-shoulder-muscle-incr', 1.0), ('upperarm-muscle-incr', 1.0), ('upperarm-scale-horiz-incr', 0.8),
                                      ('upperarm-scale-depth-incr', 0.8), ('lowerarm-muscle-incr', 1.0), ('lowerarm-scale-horiz-incr', 0.6), ('hand-scale-incr', 0.6))}}),
                       ('hulk', {'torso/torso-vshape-incr': 1.0, 'torso/torso-muscle-pectoral-incr': 1.0, 'torso/torso-muscle-dorsi-incr': 1.0, 'torso/torso-scale-horiz-incr': 1.0,
                                 'torso/torso-scale-depth-incr': 0.6, 'neck/neck-scale-horiz-incr': 1.0, 'neck/neck-scale-depth-incr': 0.8, 'neck/neck-back-scale-depth-incr': 0.3,
                                 **{f'armslegs/{sd}-{k}': v for sd in ('l', 'r') for k, v in (('upperarm-shoulder-muscle-incr', 1.0), ('upperarm-muscle-incr', 1.0), ('upperarm-scale-horiz-incr', 1.5),
                                    ('upperarm-scale-depth-incr', 1.5), ('lowerarm-muscle-incr', 1.0), ('lowerarm-scale-horiz-incr', 1.2), ('lowerarm-scale-depth-incr', 1.2), ('hand-scale-incr', 1.5),
                                    ('upperleg-muscle-incr', 0.6), ('upperleg-scale-horiz-incr', 0.5))}}),
                       ('barrel', {'torso/torso-scale-depth-incr': 1.0, 'torso/torso-scale-horiz-incr': 0.8, 'torso/torso-muscle-pectoral-incr': 0.6,
                                   'neck/neck-scale-horiz-incr': 0.8, 'neck/neck-scale-depth-incr': 0.8, 'stomach/stomach-pregnant-incr': 0.3,
                                   **{f'armslegs/{sd}-{k}': v for sd in ('l', 'r') for k, v in (('upperarm-muscle-incr', 0.8), ('lowerarm-muscle-incr', 0.8), ('hand-scale-incr', 0.4))}})):
        T = mh.targets(); ex = {k: v for k, v in extra.items() if 'targets/%s.index' % k in T.files}
        Vk = mh.morph(dict(bm if key == 'hulk' else mus, **ex)); F[key] = mh.pose_to(Vk, G, Vref=V0)[body] - Q0   # hulk: local bulk only (no second macro-muscle step)
    # bare skin under the plain set (torso + arms) and bare feet + shins (hidden by default; barefoot races show them): MakeHuman body
    # regions posed into this body, sharing m_skin
    P['bare'], P['feet'] = body_pieces(V0, G, arm, s, P['skin'].data.materials[0])
    if 'shirt' in P: sleeveless(P['shirt'])
    for nm, o in P.items():
        M = np.array(o.matrix_world, np.float32); Mi = np.linalg.inv(M)
        W = K.world_verts(o); o.shape_key_add(name='Basis')
        for key, f in F.items():
            D = idw(tree, W, f); loc = (W + D) @ Mi[:3, :3].T + Mi[:3, 3]
            sk = o.shape_key_add(name=key); sk.data.foreach_set('co', loc.astype(np.float32).ravel())
            sk.value = 0.0
    os.makedirs(WS + '/art/build', exist_ok=True)
    bpy.ops.wm.save_as_mainfile(filepath='%s/art/build/base_%s.blend' % (WS, s))
    p = K.export('%s/game_assets/chars/base_%s.glb' % (WS, s), list(P.values()), arm)
    print('[base] exported', p, os.path.getsize(p), sorted(P))
if __name__ == '__main__':
    for s in sys.argv[1:] or ['m', 'f']: build(s)
