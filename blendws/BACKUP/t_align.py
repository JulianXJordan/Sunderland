import sys, numpy as np; sys.path.insert(0, '.')
import common as K, mh
from scipy.spatial import cKDTree
K.reset(); arm, P = K.import_glb('/home/claude/blendws/art/build/src/human_m.glb')
print('PIECES', sorted(P)); G = K.bone_heads(arm); print('GLB', {k: G[k].round(3).tolist() for k in ('hips', 'head', 'uarm.L', 'hand.L', 'foot.L')})
V = mh.morph(K.RUGGED); _, body = mh.base_obj()
J = mh.joints_bl(V); print('MH', {k: J[k].round(3).tolist() for k in ('hips', 'head', 'uarm.L', 'hand.L', 'foot.L')})
Q = mh.pose_to(V, G)[body]
for k in ('skin', 'shirt', 'pants', 'boots'):
    S = K.world_verts(P[k]); d, _ = cKDTree(Q).query(S); print('DIST', k, np.percentile(d, [50, 90, 99]).round(4))
