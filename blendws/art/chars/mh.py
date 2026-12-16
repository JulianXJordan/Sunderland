# MakeHuman CC0 data, read by our own code (MakeHuman's program code is AGPL and is not used):
#   base.obj + default.mhskel + default_weights.mhw (github makehumancommunity/makehuman), targets.npz (PyPI makehuman==1.3.2)
# Provides: morphed body verts, the 163-bone skeleton collapsed to the game's 19 bones (joint heads + skin weights), and a pose
# transfer from MakeHuman's rest into the rest of a shipped realistic body (arms down), so shape fields line up with its meshes.
import json, numpy as np
MHD = '/home/claude/mh/repo/makehuman/data'; TGZ = '/home/claude/mh/x/makehuman/data/targets.npz'
FACES = []; _V0 = None; _BODY = None; _T = None; _SK = None; _W = None
def base_obj():
    global _V0, _BODY
    if _V0 is None:
        V, G = [], []; grp = None; body = set()
        for l in open(MHD + '/3dobjs/base.obj'):
            if l.startswith('v '): V.append([float(x) for x in l.split()[1:4]])
            elif l.startswith('g '): grp = l.split()[1]
            elif l.startswith('f ') and grp == 'body':
                f = [int(t.split('/')[0]) - 1 for t in l.split()[1:]]; FACES.append(f)
                for t in f: body.add(t)
        _V0 = np.array(V, np.float32); _BODY = np.array(sorted(body))
    return _V0, _BODY
def targets():
    global _T
    if _T is None: _T = np.load(TGZ, allow_pickle=True)
    return _T
def morph(w):
    V0, _ = base_obj(); V = V0.copy(); T = targets()
    for k, a in w.items():
        if not a: continue
        i = T['targets/%s.index' % k]; v = T['targets/%s.vector' % k].astype(np.float32) * 1e-3
        V[i] += a * v
    return V
def to_bl(P): return np.stack([-P[:, 0], P[:, 2], P[:, 1]], 1) * 0.1          # MakeHuman -> Blender (faces +Y, z up), metres
def skel():
    global _SK
    if _SK is None: _SK = json.load(open(MHD + '/rigs/default.mhskel'))
    return _SK
def joint(V, name):
    return V[skel()['joints'][name + '____head']].mean(0)
# the game's 19 bones: head joint in MakeHuman terms
OURS = {'hips': 'root', 'spine': 'spine04', 'chest': 'spine02', 'neck': 'neck01', 'head': 'head', 'clav.L': 'clavicle.L', 'uarm.L': 'upperarm01.L',
        'farm.L': 'lowerarm01.L', 'hand.L': 'wrist.L', 'thigh.L': 'upperleg01.L', 'shin.L': 'lowerleg01.L', 'foot.L': 'foot.L'}
for k in list(OURS):
    if k.endswith('.L'): OURS[k[:-1] + 'R'] = OURS[k][:-1] + 'R'
NAMES = ['hips', 'spine', 'chest', 'neck', 'head', 'clav.L', 'uarm.L', 'farm.L', 'hand.L', 'clav.R', 'uarm.R', 'farm.R', 'hand.R', 'thigh.L', 'shin.L', 'foot.L', 'thigh.R', 'shin.R', 'foot.R']
PARENT = {'hips': None, 'spine': 'hips', 'chest': 'spine', 'neck': 'chest', 'head': 'neck', 'clav.L': 'chest', 'uarm.L': 'clav.L', 'farm.L': 'uarm.L', 'hand.L': 'farm.L',
          'clav.R': 'chest', 'uarm.R': 'clav.R', 'farm.R': 'uarm.R', 'hand.R': 'farm.R', 'thigh.L': 'hips', 'shin.L': 'thigh.L', 'foot.L': 'shin.L',
          'thigh.R': 'hips', 'shin.R': 'thigh.R', 'foot.R': 'shin.R'}
def collapse():
    """MakeHuman bone -> one of our 19 (walk up the parents until a mapped bone)"""
    sk = skel()['bones']; inv = {v: k for k, v in OURS.items()}; extra = {'spine05': 'hips', 'pelvis.L': 'hips', 'pelvis.R': 'hips', 'spine03': 'spine', 'spine01': 'chest',
                                                                          'neck02': 'neck', 'neck03': 'neck'}
    out = {}
    for b in sk:
        c = b
        while c and c not in inv and c not in extra: c = sk[c]['parent']
        out[b] = inv.get(c) or extra.get(c) or 'hips'
    return out
def weights():
    """(n verts x 19) skin weights on the full base.obj vertex list"""
    global _W
    if _W is None:
        V0, _ = base_obj(); W = np.zeros((len(V0), len(NAMES)), np.float32); cm = collapse(); ix = {n: i for i, n in enumerate(NAMES)}
        for b, lst in json.load(open(MHD + '/rigs/default_weights.mhw'))['weights'].items():
            j = ix[cm.get(b, 'hips')]
            for vi, w in lst: W[vi, j] += w
        s = W.sum(1, keepdims=True); s[s == 0] = 1; _W = W / s
    return _W
def joints_bl(V):
    return {n: to_bl(joint(V, OURS[n])[None])[0] for n in NAMES}
def rot_between(a, b):
    a = a / np.linalg.norm(a); b = b / np.linalg.norm(b); v = np.cross(a, b); c = float(np.dot(a, b))
    if np.linalg.norm(v) < 1e-8: return np.eye(3, dtype=np.float32)
    K = np.array([[0, -v[2], v[1]], [v[2], 0, -v[0]], [-v[1], v[0], 0]], np.float32)
    return (np.eye(3) + K + K @ K * (1 / (1 + c))).astype(np.float32)
def pose_to(V, G, Vref=None):
    """MakeHuman verts V (any morph) -> the rest of a shipped body whose bone heads are G (Blender coords): every bone is placed at G's head
    and the arm chains are rotated onto G's directions (linear blend skinning with the collapsed MakeHuman weights).
    Vref: the morph whose skeleton defines the rotations (use the base morph so every morph gets the same rotations)."""
    J = joints_bl(V); Jr = joints_bl(Vref if Vref is not None else V); P = to_bl(V); W = weights()
    R = {n: np.eye(3, dtype=np.float32) for n in NAMES}
    for s in ('L', 'R'):   # rotate the arms: clavicle -> upper arm -> forearm -> hand, each onto the target's bone direction
        acc = np.eye(3, dtype=np.float32)
        for a, b in (('clav.' + s, 'uarm.' + s), ('uarm.' + s, 'farm.' + s), ('farm.' + s, 'hand.' + s)):
            d0 = acc @ (Jr[b] - Jr[a]); acc = rot_between(d0, G[b] - G[a]) @ acc; R[a] = acc.copy()
        R['hand.' + s] = acc.copy()
    out = np.zeros_like(P)
    for i, n in enumerate(NAMES):
        w = W[:, i]
        if not w.any(): continue
        out += w[:, None] * ((P - J[n]) @ R[n].T + G[n])
    return out
