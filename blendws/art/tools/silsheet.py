# black-silhouette line-up of base+part races (Blender, ortho, workbench flat black on white): the base body + race part + its
# hairstyle files, the race build morphs, the rc bone proportions (as the runtime applies them: offsets scaled, limb segments
# stretched) and the game's race height. Rows: front, side. usage: python3 silsheet.py out.png rid_s rid_s ... (human_m = plain base)
import sys, os, json, math, numpy as np, bpy
from mathutils import Vector, Matrix
WS = '/home/claude/blendws'; out = sys.argv[1]; items = sys.argv[2:]
SC = {'highelf': 1.05, 'woodelf': 1.02, 'darkelf': 1, 'dwarf': 0.86, 'orc': 1.12, 'halfling': 0.76, 'human': 1, 'tiefling': 1.02, 'dragonborn': 1.12,
      'goliath': 1.25, 'gnome': 0.74, 'goblin': 0.78, 'aasimar': 1.03, 'halfelf': 1.02, 'halforc': 1.05, 'duergar': 0.86, 'firbolg': 1.16, 'fey': 0.84, 'dhampir': 1.01, 'revenant': 1.0, 'emberkin': 1.0, 'undine': 1.0, 'shardborn': 1.05,
      'beastkin': 1.02, 'felinari': 1.0, 'kobold': 0.78, 'minotaur': 1.2, 'saurian': 1.04}
def src(n):
    p = '%s/game_assets/chars/%s.glb' % (WS, n)
    return p if b'EXT_meshopt' not in open(p, 'rb').read(4096) else '%s/art/build/src/%s.glb' % (WS, n)
def imp(p):
    before = set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=p); return [o for o in bpy.data.objects if o not in before]
def piece(o):
    p = o
    while p and p.name[:2] not in ('h_', 'r_'): p = p.parent
    return p.name if p else o.name
bpy.ops.wm.read_factory_settings(use_empty=True); scn = bpy.context.scene
JN = {'hips', 'spine', 'chest', 'neck', 'head', 'clav.L', 'uarm.L', 'farm.L', 'hand.L', 'clav.R', 'uarm.R', 'farm.R', 'hand.R', 'thigh.L', 'shin.L', 'foot.L', 'thigh.R', 'shin.R', 'foot.R'}
groups = []
for it in items:
    rid, s = it.rsplit('_', 1); rc = {} if rid == 'human' else json.load(open((os.environ.get('RCDIR') or WS + '/art/build') + '/race_%s.rc.json' % it))
    A = imp(src('base_' + s)); arm = next(o for o in A if o.type == 'ARMATURE')
    B = [] if rid == 'human' else imp(os.environ['PARTDIR'] + '/race_%s.glb' % it if os.environ.get('PARTDIR') else src('race_' + it))
    H = []
    for h in rc.get('hairs', []): H += imp(src('hair_' + h))
    print('HAIR', it, [(o.name, o.type, o.parent and o.parent.name, [m.type for m in o.modifiers]) for o in H])
    parts = {piece(o)[2:].split('.')[0] for o in B if o.type == 'MESH'}
    show = {'bare', 'shirt', 'pants', 'belt', 'boots', 'skin', 'hair', 'hairc'}
    if rc.get('feet'): show = (show - {'boots'}) | {'feet'}
    if rc.get('bald'): show -= {'hair', 'hairc'}
    hide_base = parts | ({'hair', 'hairc'} if H else set())
    W = rc.get('morph', {}); fit = rc.get('hairfit', {})
    for o in A + B + H:
        if o.type != 'MESH': continue
        nm = piece(o); own = nm[2:].split('.')[0]
        if o in A: vis = own in show and own not in hide_base
        else: vis = (own in show) or own.startswith('x_') or o in H
        o.hide_render = not vis
        if o.data.shape_keys:
            for kb in o.data.shape_keys.key_blocks[1:]: kb.value = W.get(kb.name, 0)
        if o in H and fit.get('scalp'):   # hairfit: scale + shift about the head centre (glTF axes -> Blender x, -z, y)
            f = fit['scalp']; c = Vector((f['c'][0], -f['c'][2], f['c'][1])); t = Vector((f['t'][0], -f['t'][2], f['t'][1])); sv = (f['s'][0], f['s'][2], f['s'][1])
            M = Matrix.Translation(c + t) @ Matrix.Diagonal((*sv, 1)) @ Matrix.Translation(-c); o.data.transform(o.matrix_world.inverted() @ M @ o.matrix_world)
        # every armature-deformed mesh follows the body armature
        for m in o.modifiers:
            if m.type == 'ARMATURE': m.object = arm
        mw = o.matrix_world.copy(); o.parent = arm; o.matrix_world = mw
    for o in B + H:
        if o.type == 'ARMATURE': o.hide_render = True
    # proportions (runtime rcApplyPart): offsets of these bones scale; limb segments stretch along the bone
    ts = rc.get('scale', {}); pb = arm.pose.bones; bpy.context.view_layer.update()
    for n in ('spine', 'chest', 'neck', 'head', 'clav.L', 'clav.R', 'uarm.L', 'uarm.R', 'thigh.L', 'thigh.R'):
        b = arm.data.bones.get(n)
        if not b or not b.parent: continue
        d = (b.head_local - b.parent.head_local) * (ts.get(n, 1) - 1); pb[n].location = b.matrix_local.to_3x3().inverted() @ d
    for a, b_, c in (('thigh.L', 'shin.L', 'foot.L'), ('thigh.R', 'shin.R', 'foot.R'), ('uarm.L', 'farm.L', 'hand.L'), ('uarm.R', 'farm.R', 'hand.R')):
        sb, sc_ = ts.get(b_, 1), ts.get(c, 1)
        if a in pb: pb[a].scale = (1, sb, 1); pb[b_].scale = (1, sc_ / sb, 1); pb[c].scale = (1, 1 / sc_, 1)
    if os.environ.get('POSE'):   # arms out (A-pose) and elbows bent: shows arm mass and joint deformation away from the body
        from mathutils import Quaternion
        ang = [float(x) for x in os.environ['POSE'].split(',')]   # shoulder abduction deg, elbow bend deg
        for L, sg in (('L', 1), ('R', -1)):
            for bn, a_, ax in (('uarm.' + L, ang[0], Vector((0, sg, 0))), ('farm.' + L, ang[1], Vector((1, 0, 0)))):
                b = arm.data.bones[bn]; Mw = b.matrix_local.to_3x3(); axl = Mw.inverted() @ ax
                pb[bn].rotation_mode = 'QUATERNION'; pb[bn].rotation_quaternion = Quaternion(axl, math.radians(a_))
    k = SC.get(rid, 1); arm.scale = (k, k, k); groups.append((it, arm, [o for o in A + B + H if o.type == 'MESH' and not o.hide_render]))
bpy.context.view_layer.update()
scn.render.engine = 'BLENDER_WORKBENCH'; scn.display.shading.light = 'STUDIO' if os.environ.get('SHADE') else 'FLAT'; scn.display.shading.color_type = 'SINGLE'; scn.display.shading.single_color = (0.6, 0.6, 0.6) if os.environ.get('SHADE') else (0, 0, 0)
scn.view_settings.view_transform = 'Standard'; scn.world = bpy.data.worlds.new('w'); scn.display.shading.background_type = 'WORLD'; scn.world.color = (1, 1, 1)
n = len(groups); gap = float(os.environ.get('GAP', 0.95))
for row, rot in ((0, 0.0), (1, math.pi / 2)):
    for i, (it, arm, ms) in enumerate(groups):
        arm.location = (-i * gap, 0, 0); arm.rotation_mode = 'XYZ'; arm.rotation_euler = (0, 0, rot)
    bpy.context.view_layer.update()
    cam = bpy.data.objects.get('cam') or bpy.data.objects.new('cam', bpy.data.cameras.new('cam'))
    if cam.name not in scn.collection.objects: scn.collection.objects.link(cam)
    scn.camera = cam; cam.data.type = 'ORTHO'; cam.data.ortho_scale = n * gap; cam.location = (-(n - 1) * gap / 2, 20, 1.22); cam.rotation_euler = (math.pi / 2, 0, math.pi)
    rm_ = float(os.environ.get('RES', 1)); scn.render.resolution_x = int(180 * n * rm_ * gap / 0.95); scn.render.resolution_y = int(480 * rm_)
    scn.render.filepath = '/tmp/sil_row%d.png' % row; bpy.ops.render.render(write_still=True)
from PIL import Image, ImageDraw, ImageFont
F = ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf', 15)
rows = [Image.open('/tmp/sil_row%d.png' % r).convert('RGB') for r in (0, 1)]
o = Image.new('RGB', (rows[0].width, sum(r.height for r in rows) + 30), (255, 255, 255)); o.paste(rows[0], (0, 0)); o.paste(rows[1], (0, rows[0].height))
d = ImageDraw.Draw(o); w = rows[0].width / n
for i, (it, _, _) in enumerate(groups): d.text((i * w + 8, o.height - 24), it, fill=(0, 0, 0), font=F)
o.save(out); print('saved', out, o.size)
