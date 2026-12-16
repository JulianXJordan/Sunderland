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
def feet_piece(V0, G, arm, s):
    import bmesh
    W = mh.weights(); Q = mh.pose_to(V0, G); fi = mh.NAMES.index('foot.L'), mh.NAMES.index('foot.R')
    zA = min(G['foot.L'][2], G['foot.R'][2]) + 0.075
    keep = [f for f in mh.FACES if all(Q[v][2] < zA for v in f) and all(W[v, fi[0]] + W[v, fi[1]] + W[v, mh.NAMES.index('shin.L')] + W[v, mh.NAMES.index('shin.R')] > 0.5 for v in f)]
    used = sorted({v for f in keep for v in f}); ix = {v: i for i, v in enumerate(used)}
    me = bpy.data.meshes.new('h_feet'); me.from_pydata([tuple(Q[v]) for v in used], [], [[ix[v] for v in f] for f in keep]); me.update()
    o = bpy.data.objects.new('h_feet', me); bpy.context.scene.collection.objects.link(o); o.parent = arm
    for i, n in enumerate(mh.NAMES):
        g = o.vertex_groups.new(name=n); w = W[used, i]
        for k in np.nonzero(w > 1e-3)[0]: g.add([int(k)], float(w[k]), 'REPLACE')
    mm = o.modifiers.new('arm', 'ARMATURE'); mm.object = arm
    for p in me.polygons: p.use_smooth = True
    dm = o.modifiers.new('dec', 'DECIMATE'); dm.ratio = 700 / (2 * len(keep)); bpy.context.view_layer.objects.active = o
    bpy.ops.object.modifier_move_to_index(modifier='dec', index=0); bpy.ops.object.modifier_apply(modifier='dec')
    mt = bpy.data.materials.new('m_feet'); mt.use_nodes = True; b = mt.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (0.8, 0.596, 0.478, 1); b.inputs['Roughness'].default_value = 0.6; me.materials.append(mt)
    print('[base] feet faces', len(keep)); return o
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
                       ('barrel', {'torso/torso-scale-depth-incr': 1.0, 'torso/torso-scale-horiz-incr': 0.8, 'torso/torso-muscle-pectoral-incr': 0.6,
                                   'neck/neck-scale-horiz-incr': 0.8, 'neck/neck-scale-depth-incr': 0.8, 'stomach/stomach-pregnant-incr': 0.3,
                                   **{f'armslegs/{sd}-{k}': v for sd in ('l', 'r') for k, v in (('upperarm-muscle-incr', 0.8), ('lowerarm-muscle-incr', 0.8), ('hand-scale-incr', 0.4))}})):
        T = mh.targets(); ex = {k: v for k, v in extra.items() if 'targets/%s.index' % k in T.files}
        Vk = mh.morph(dict(mus, **ex)); F[key] = mh.pose_to(Vk, G, Vref=V0)[body] - Q0
    # bare feet (hidden by default; barefoot races show them): the MakeHuman feet, posed into this body, plain skin material
    P['feet'] = feet_piece(V0, G, arm, s)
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
