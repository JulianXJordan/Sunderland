# quick Blender preview of base + race part (Cycles CPU, flat colours): front / side / back / face. usage: preview.py rid_s [out.png]
import sys, os, json, numpy as np, bpy
sys.path.insert(0, '/home/claude/blendws/art/chars'); import common as K
n = sys.argv[-1] if not sys.argv[-1].endswith('.png') else sys.argv[-2]; out = sys.argv[-1] if sys.argv[-1].endswith('.png') else '/home/claude/blendws/art/shots/prev/%s.png' % n
WS = '/home/claude/blendws'
HAIRS = []
if n.startswith('hair_'): HAIRS = n.split('+'); s = HAIRS[0].rsplit('_', 1)[1]; rid = 'woodelf'; rc = {}
else:
    rid, s = n.rsplit('_', 1); rc = json.load(open('%s/art/build/race_%s.rc.json' % (WS, n)))
HAIR = {'highelf': (0.85, 0.85, 0.87), 'darkelf': (0.93, 0.93, 0.95), 'woodelf': (0.3, 0.18, 0.1), 'orc': (0.08, 0.07, 0.07), 'dwarf': (0.5, 0.17, 0.07), 'halfling': (0.33, 0.2, 0.1), 'tiefling': (0.05, 0.04, 0.04), 'gnome': (0.6, 0.25, 0.08), 'goblin': (0.15, 0.1, 0.06), 'dragonborn': (0, 0, 0), 'goliath': (0, 0, 0), 'aasimar': (.85, .85, .87), 'halfelf': (.3, .2, .1), 'halforc': (.05, .05, .05), 'duergar': (.4, .4, .4), 'firbolg': (.25, .2, .1), 'fey': (.85, .7, .85), 'dhampir': (.05, .05, .05), 'revenant': (.5, .5, .45), 'emberkin': (1, .4, .1), 'undine': (.1, .35, .3), 'shardborn': (.7, .75, 1)}
SKIN = {'highelf': (0.9, 0.75, 0.65), 'darkelf': (0.5, 0.48, 0.58), 'woodelf': (0.62, 0.42, 0.3), 'orc': (0.42, 0.5, 0.35), 'dwarf': (0.8, 0.55, 0.45), 'halfling': (0.85, 0.6, 0.48), 'tiefling': (0.6, 0.18, 0.15), 'gnome': (0.88, 0.62, 0.52), 'goblin': (0.55, 0.62, 0.25), 'dragonborn': (0.45, 0.4, 0.25), 'goliath': (0.55, 0.57, 0.6), 'aasimar': (.85, .62, .4), 'halfelf': (.82, .6, .46), 'halforc': (.5, .55, .4), 'duergar': (.45, .47, .52), 'firbolg': (.4, .47, .6), 'fey': (.8, .7, .85), 'dhampir': (.9, .86, .86), 'revenant': (.6, .62, .58), 'emberkin': (.18, .14, .13), 'undine': (.3, .55, .55), 'shardborn': (.65, .72, .95)}
K.reset()
def imp(p):
    before = set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=p); return [o for o in bpy.data.objects if o not in before]
_s = '%s/game_assets/chars/base_%s.glb' % (WS, s); A = imp(_s if b'EXT_meshopt' not in open(_s, 'rb').read(4096) else '%s/art/build/src/base_%s.glb' % (WS, s))
B = sum([imp('%s/game_assets/chars/%s.glb' % (WS, h)) for h in HAIRS], []) if HAIRS else imp('%s/art/build/src/race_%s.glb' % (WS, n))
def piece(o):
    p = o
    while p and not p.name[:2] in ('h_', 'r_'): p = p.parent
    return p.name if p else o.name
def flat(c, alpha_from=None):
    m = bpy.data.materials.new('f'); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value = (*c, 1); b.inputs['Roughness'].default_value = 0.7
    if alpha_from is not None:
        t = m.node_tree.nodes.new('ShaderNodeTexImage'); t.image = alpha_from; m.node_tree.links.new(t.outputs['Alpha'], b.inputs['Alpha'])
        mx = m.node_tree.nodes.new('ShaderNodeMixRGB'); mx.blend_type = 'MULTIPLY'; mx.inputs[0].default_value = 1; mx.inputs[1].default_value = (*c, 1)
        m.node_tree.links.new(t.outputs['Color'], mx.inputs[2]); m.node_tree.links.new(mx.outputs[0], b.inputs['Base Color'])
    return m
show = {'h_bare', 'h_shirt', 'h_pants', 'h_belt', 'h_boots', 'h_eyes'}
if rc.get('feet'): show = (show - {'h_boots'}) | {'h_feet'}
if rc.get('bald'): show = show - {'h_hair', 'h_hairc'}
if any(o.name.startswith('r_bare') for o in B): show = show - {'h_bare'}
W = dict(rc.get('morph', {}))
for o in A + B:
    if o.type != 'MESH': continue
    nm = piece(o); vis = nm in show or nm.startswith('r_')
    if nm == 'r_eyes': vis = False
    if HAIRS and nm in ('h_skin', 'h_eyes'): vis = True
    if nm.startswith('r_x_ring'): vis = True
    o.hide_render = not vis
    if o.data.shape_keys:
        for kb in o.data.shape_keys.key_blocks[1:]: kb.value = W.get(kb.name, 0)
    if not vis: continue
    img = None
    for m in o.data.materials:
        if m and m.node_tree:
            for nd in m.node_tree.nodes:
                if nd.type == 'TEX_IMAGE' and nd.image and 'race_hair' in nd.image.name: img = nd.image
    if nm.startswith('r_x_ring'): continue
    SKIN.setdefault(rid, (0.5, 0.45, 0.4)); HAIR.setdefault(rid, (0.2, 0.15, 0.1))
    c = (0.15, 0.1, 0.08) if any(t in nm for t in ('horn', 'spade', 'ridge', 'strap')) else (0.5, 0.15, 0.12) if 'frill' in nm else (0.6, 0.45, 0.2) if 'gog' in nm else SKIN[rid] if nm.startswith('r_x_sk') or nm in ('r_skin', 'r_bare', 'h_skin', 'h_bare', 'h_feet') else HAIR[rid] if 'hair' in nm else (0.55, 0.6, 0.7) if nm in ('h_shirt', 'h_pants') else (0.3, 0.22, 0.15) if nm in ('h_belt', 'h_boots') else (0.8, 0.75, 0.6)
    mt = flat(c, img if nm == 'r_hairc' else None); o.data.materials.clear(); o.data.materials.append(mt)
sc = bpy.context.scene; sc.render.engine = 'CYCLES'; sc.cycles.samples = 12; sc.cycles.device = 'CPU'; sc.render.resolution_x = 360; sc.render.resolution_y = 640
sc.world = bpy.data.worlds.new('w'); sc.world.use_nodes = True; sc.world.node_tree.nodes['Background'].inputs[0].default_value = (0.75, 0.75, 0.78, 1); sc.world.node_tree.nodes['Background'].inputs[1].default_value = 1.0
L = bpy.data.lights.new('sun', 'SUN'); L.energy = 3; lo = bpy.data.objects.new('sun', L); sc.collection.objects.link(lo); lo.rotation_euler = (0.8, 0.2, 0.6)
cam = bpy.data.cameras.new('c'); cam.lens = 50; co = bpy.data.objects.new('c', cam); sc.collection.objects.link(co); sc.camera = co
arm = next(o for o in A if o.type == 'ARMATURE'); hz = max(K.bone_heads(arm)['head'][2], 0.5)
from mathutils import Vector
tiles = []
for name, ang, dist, tz, h in (('front', 0, 3.6, 0.9, 0.95), ('side', 90, 3.6, 0.9, 0.95), ('back', 180, 3.6, 0.9, 0.95), ('face', float(os.environ.get('FACE_ANG', 25)), float(os.environ.get('FACE_D', 0.9)), hz + 0.05, hz + 0.08)):
    a = np.radians(ang); co.location = Vector((np.sin(a) * dist, np.cos(a) * dist, h)); d = Vector((0, 0, tz)) - co.location; co.rotation_euler = d.to_track_quat('-Z', 'Y').to_euler()
    p = '/tmp/prev_%s_%s.png' % (n, name); sc.render.filepath = p; bpy.ops.render.render(write_still=True); tiles.append(p)
from PIL import Image
ims = [Image.open(p) for p in tiles]; o = Image.new('RGB', (360 * 4, 640))
for i, im in enumerate(ims): o.paste(im.convert('RGB'), (360 * i, 0))
o.save(out); print('saved', out)
