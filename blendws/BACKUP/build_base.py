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
def build(s):
    K.reset(); arm, P = K.import_glb('%s/art/build/src/human_%s.glb' % (WS, s)); G = K.bone_heads(arm)
    if 'hair' in P and 'eyes' in P:   # the shipped male h_hair has the beard merged in; bases serve other races: no beard (hair agent)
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
    for nm, o in P.items():
        M = np.array(o.matrix_world, np.float32); Mi = np.linalg.inv(M)
        W = K.world_verts(o); o.shape_key_add(name='Basis')
        for key, f in F.items():
            D = idw(tree, W, f); loc = (W + D) @ Mi[:3, :3].T + Mi[:3, 3]
            sk = o.shape_key_add(name=key); sk.data.foreach_set('co', loc.astype(np.float32).ravel())
    os.makedirs(WS + '/art/build', exist_ok=True)
    bpy.ops.wm.save_as_mainfile(filepath='%s/art/build/base_%s.blend' % (WS, s))
    p = K.export('%s/game_assets/chars/base_%s.glb' % (WS, s), list(P.values()), arm)
    print('[base] exported', p, os.path.getsize(p), sorted(P))
if __name__ == '__main__':
    for s in sys.argv[1:] or ['m', 'f']: build(s)
