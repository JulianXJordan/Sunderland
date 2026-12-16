# HAIRSTYLE LIBRARY: each style is its own small file hair_<id>_<s>.glb on the shared base head (base_<s>), reusable by every race with a
# human-like head. The race part's rc.json names its styles (rc.hairs) and a per-race fit (scalp / jaw scale about the head centre), which
# the runtime applies through the skinned mesh's bind matrix. Meshes: r_hair (scalp cap, opaque), r_hairc (strand cards / braids / beard,
# alpha-tested), r_x_ring* (metal rings, own material). Greyscale strand atlas (hairgen.atlas): the runtime tints it with the race colour.
# Styles (refs/facehair, Tier A):
#   F02 long loose, centre parting (FH014)            M04 shoulder length, wavy (FH004)          F07 twin braids (FH019)
#   BR2 two side braids only (orc f)                  BR4 four thin side braids (wood elf add-on) UC undercut crest + topknot + back braid
#   CU short curls (halfling m)                       CL shoulder curls (halfling f)            B05 braided goatee + rings (FH029)
#   B05L full beard + braided goatee, 2 rings (dwarf: B05 grown long)
# usage: python3 build_hair.py F02_f M04_m ...
import sys, os, json, numpy as np
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import bpy, common as K, mh, hairgen as HG
from scipy.spatial import cKDTree
WS = '/home/claude/blendws'

def build(sid, s):
    name = 'hair_%s_%s' % (sid, s)
    bpy.ops.wm.open_mainfile(filepath='%s/art/build/base_%s.blend' % (WS, s))
    arm = next(o for o in bpy.data.objects if o.type == 'ARMATURE'); G = K.bone_heads(arm)
    P = {o.name[2:]: o for o in bpy.data.objects if o.type == 'MESH'}
    groups = [g.name for g in P['skin'].vertex_groups]
    proxy = np.concatenate([K.world_verts(P[k]) for k in ('shirt', 'bare') if k in P])
    bm = K.FEMALE if s == 'f' else K.RUGGED; _, body = mh.base_obj(); V0 = mh.morph(bm); Q = mh.pose_to(V0, G)
    W = mh.weights(); hw = W[:, mh.NAMES.index('head')]; J = mh.skel()['joints']
    eye = np.mean([Q[J['eye.%s____head' % sd]].mean(0) for sd in ('L', 'R')], 0)
    mouth = np.mean([Q[J[j + '____head']].mean(0) for j in ('oris01', 'oris05', 'oris03.L', 'oris03.R')], 0)
    headpts = Q[body][(hw[body] + W[body, mh.NAMES.index('neck')]) > 0.3]
    for o in list(P.values()): bpy.data.objects.remove(o, do_unlink=True)
    T = mh.targets(); eidx = np.unique(np.concatenate([T['targets/ears/%s-ear-%s.index' % (sd, k)] for sd in ('l', 'r') for k in ('shape-pointed', 'scale-incr', 'wing-incr')])).astype(np.int64)
    H = HG.Hair(np.concatenate([proxy, headpts]), None, G, {'eye': eye, 'mouth': mouth})
    im = HG.atlas(); mc, mcap = HG.mats(im)
    metal = bpy.data.materials.new('m_ring'); metal.use_nodes = True; b_ = metal.node_tree.nodes['Principled BSDF']
    b_.inputs['Base Color'].default_value = (0.42, 0.33, 0.2, 1); b_.inputs['Metallic'].default_value = 0.85; b_.inputs['Roughness'].default_value = 0.4
    objs = []; fit = 'scalp'
    def cap(crest=None, lift=0.008, curly=False):
        c = HG.skin_cap((Q, mh.FACES, hw, eidx), groups, H.F, None, crest=crest, lift=lift); c.name = 'r_hair'; c.data.name = 'r_hair'
        if curly: c.shape_key_add(name='Basis'); HG.cap_puff(c, 0.01)
        HG.cap_uv(c, 'curly' if curly else 'straight'); c.data.materials.clear(); c.data.materials.append(mcap); objs.append(c); return K.world_verts(c)
    def braid_ties(Pth, ts=(0.97,)):
        for t in ts:
            i = min(len(Pth) - 2, int(t * (len(Pth) - 1))); d = Pth[i + 1] - Pth[i]
            objs.append(HG.ring(Pth[i], d, 0.008, 0.016, groups, metal, 'r_x_ring%d' % len(objs)))
    ear_y = float(Q[eidx][:, 1].mean())
    if sid == 'F02':
        cw = cap(); HG.parted(H, cw, 0.5 if s == 'f' else 0.44, n=110, layers=3, width=0.038)
    elif sid == 'M04':
        cw = cap(); HG.parted(H, cw, 0.2, n=100, layers=3, wave=0.004, width=0.04, front_fall=0.0)
    elif sid == 'F07':
        cw = cap(lift=0.005); HG.parted(H, cw, 0.1, n=120, layers=2, back_to=True)
        for sx in (-1, 1):   # twin braids from behind the ears, down the front of the shoulders
            r = cw[np.argmin(np.abs(cw[:, 0] - sx * 0.062) * 3 + np.abs(cw[:, 1] - (ear_y - 0.03)) + np.abs(cw[:, 2] - (eye[2] - 0.01)))]
            Pth = H.path(r, 0.42, comb=0.0, clear=0.016, drift=(sx * 0.02, 0.15, 0)); H.braid(Pth, 0.03); braid_ties(Pth)
    elif sid == 'BR2':
        for sx in (-1, 1):
            r = np.array([sx * 0.06, ear_y - 0.035, eye[2] + 0.0], np.float32); Pth = H.path(r, 0.34, comb=0.0, clear=0.016, drift=(sx * 0.02, 0.12, 0)); H.braid(Pth, 0.028); braid_ties(Pth)
    elif sid == 'BR4':
        for sx, dy, L in ((-0.062, -0.02, 0.4), (0.062, -0.02, 0.4), (-0.05, -0.06, 0.32), (0.05, -0.06, 0.32)):
            r = np.array([sx, ear_y + dy, eye[2] + 0.03], np.float32); Pth = H.path(r, L, comb=0.1, clear=0.026, drift=(np.sign(sx) * 0.05, 0.2 if dy > -0.04 else -0.1, 0)); H.braid(Pth, 0.017); braid_ties(Pth)
    elif sid == 'UC':
        cw = cap(crest=0.042, lift=0.012)
        top = cw[np.argmax(cw[:, 2] - 0.3 * cw[:, 1])]
        objs.append(HG.bun(top + np.array([0, -0.01, 0], np.float32), [(0.025, 0.034), (0.055, 0.028)] if s == 'm' else [(0.03, 0.042)], groups, mcap))
        H.short(cw, 0.035, n=70, width=0.03, kind='straight')
        if s == 'm': H.back_braid(cw, 0.32)
    elif sid == 'CU':
        cw = cap(lift=0.013, curly=True); H.short(cw, 0.07, n=110, width=0.04)
    elif sid == 'CL':
        cw = cap(lift=0.013, curly=True); H.short(cw, 0.08, n=80, width=0.045); HG.parted(H, cw, 0.2, n=110, layers=2, kind='curly', width=0.05, wave=0.006, front_fall=0.2)
    elif sid in ('B05', 'B05L'):
        fit = 'jaw'; long_ = sid == 'B05L'
        H.beard(0.13 if long_ else 0.055, n=110 if long_ else 90, width=0.03)
        Pth = H.path(np.array([0, mouth[1] + 0.004, mouth[2] - 0.055], np.float32), 0.3 if long_ else 0.2, comb=-0.1, clear=0.024, drift=(0, 0.06, 0))
        H.braid(Pth, 0.03 if long_ else 0.026); braid_ties(Pth, (0.35, 0.7) if long_ else (0.45, 0.8))
        if long_:
            for sx in (-0.03, 0.03):
                P2 = H.path(np.array([sx, mouth[1] - 0.006, mouth[2] - 0.045], np.float32), 0.24, comb=-0.1, clear=0.026, drift=(np.sign(sx) * 0.03, 0.06, 0)); H.braid(P2, 0.022); braid_ties(P2, (0.85,))
    o = H.build('r_hairc', groups, mc)
    if o: objs.append(o)
    for ob in objs:
        ob.parent = arm; mm = ob.modifiers.new('arm', 'ARMATURE'); mm.object = arm
    json.dump({'fit': fit}, open('%s/art/build/%s.rc.json' % (WS, name), 'w'))
    p = K.export('%s/game_assets/chars/%s.glb' % (WS, name), objs, arm)
    print('[hair]', name, os.path.getsize(p), 'cards', len(o.data.polygons) if o else 0)

if __name__ == '__main__':
    for a in sys.argv[1:]:
        sid, s = a.rsplit('_', 1); build(sid, s)
