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
                    prop=lambda s: {'neck/neck-scale-vert-incr': 0.5, f'macrodetails/height/{g(s)}-young-averagemuscle-averageweight-maxheight': 0.6}, build={'slim': 0.55}),
    'woodelf': dict(ear_amp=3.6, face=lambda s: dict(EARS, **{'cheek/l-cheek-bones-incr': 0.5, 'cheek/r-cheek-bones-incr': 0.5, 'nose/nose-point-up': 0.3, 'eyebrows/eyebrows-angle-up': 0.3,
                                                 'chin/chin-triangle': 0.4}), prop=lambda s: {f'macrodetails/height/{g(s)}-young-averagemuscle-averageweight-maxheight': 0.25}, build={'slim': 0.45}),
    'darkelf': dict(ear_amp=3.6, face=lambda s: dict(EARS, **{'cheek/l-cheek-bones-incr': 0.8, 'cheek/r-cheek-bones-incr': 0.8, 'cheek/l-cheek-volume-decr': 0.5, 'cheek/r-cheek-volume-decr': 0.5,
                                                 'eyebrows/eyebrows-angle-up': 0.6, 'nose/nose-scale-horiz-decr': 0.2, 'chin/chin-prominent-incr': 0.3}), prop=lambda s: {}, build={'slim': 0.5}),
    'dwarf': dict(face=lambda s: {'nose/nose-scale-horiz-incr': 0.6, 'nose/nose-volume-incr': 0.7, 'nose/nose-point-width-incr': 0.5, 'eyebrows/eyebrows-trans-forward': 0.8,
                                  'head/head-square': 0.6, 'head/head-scale-horiz-incr': 0.3, 'neck/neck-scale-horiz-incr': 0.8},
                  prop=lambda s: {f'macrodetails/height/{g(s)}-young-averagemuscle-averageweight-minheight': 1.0, 'armslegs/l-upperleg-scale-vert-decr': 0.8, 'armslegs/r-upperleg-scale-vert-decr': 0.8,
                                  'armslegs/l-lowerleg-scale-vert-decr': 0.8, 'armslegs/r-lowerleg-scale-vert-decr': 0.8, 'neck/neck-scale-vert-decr': 0.6}, build={'heavy': 0.75}),
    'orc': dict(face=lambda s: {'head/head-square': 0.8, 'chin/chin-width-incr': 0.9, 'chin/chin-prominent-incr': 0.4, 'eyebrows/eyebrows-trans-forward': 1.0, 'eyebrows/eyebrows-angle-down': 0.6,
                                'nose/nose-width1-incr': 0.7, 'nose/nose-flaring-incr': 0.7, 'nose/nose-scale-horiz-incr': 0.6, 'nose/nose-point-width-incr': 0.6, 'nose/nose-trans-up': 0.3,
                                'mouth/mouth-scale-horiz-incr': 0.4, 'mouth/mouth-lowerlip-volume-incr': 0.5, 'neck/neck-scale-horiz-incr': 1.0, 'ears/l-ear-shape-pointed': 0.8,
                                'ears/r-ear-shape-pointed': 0.8, 'forehead/forehead-nubian-incr': 0.5},
                prop=lambda s: {f'macrodetails/height/{g(s)}-young-averagemuscle-averageweight-maxheight': 0.4}, extras=['tusks'], build={'heavy': 0.6}),
    'halfling': dict(face=lambda s: {'head/head-round': 0.6, 'head/head-scale-horiz-incr': 0.2, 'cheek/l-cheek-volume-incr': 0.5, 'cheek/r-cheek-volume-incr': 0.5, 'nose/nose-point-up': 0.4,
                                     'nose/nose-scale-vert-decr': 0.3, 'ears/l-ear-shape-pointed': 0.45, 'ears/r-ear-shape-pointed': 0.45, 'ears/l-ear-scale-incr': 0.4, 'ears/r-ear-scale-incr': 0.4},
                     prop=lambda s: {f'macrodetails/height/{g(s)}-young-averagemuscle-averageweight-minheight': 1.0, 'armslegs/l-lowerleg-scale-vert-decr': 0.3,
                                     'armslegs/r-lowerleg-scale-vert-decr': 0.3}, build={'heavy': 0.35}),
}
KEEP = ('skin', 'eyes', 'hair', 'hairc')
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
        o.data.materials.clear(); o.data.materials.append(slot_mat())   # the runtime swaps in the base instance's material (a textured
                                                                        # stand-in keeps the exporter writing the UVs)
    objs = list(P.values())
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
    json.dump({'scale': sc, 'hips': round(hip, 4), 'height': round(H, 4), 'morph': R.get('build', {})}, open('%s/art/build/%s.rc.json' % (WS, name), 'w'))
    p = K.export('%s/game_assets/chars/%s.glb' % (WS, name), objs, arm)
    print('[part] exported', p, os.path.getsize(p), 'hips', round(hip, 3), 'legs', sc['shin.L'], sc['foot.L'])
if __name__ == '__main__':
    for a in sys.argv[1:]:
        rid, s = a.rsplit('_', 1); build(rid, s)
