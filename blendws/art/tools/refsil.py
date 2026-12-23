# reference GLB silhouettes (front + side, black on white, ortho, height-normalised). usage: refsil.py out.png "<Race> - Masculine.glb" ...
import sys, bpy, numpy as np
from mathutils import Vector
out = sys.argv[sys.argv.index('--') + 1]; files = sys.argv[sys.argv.index('--') + 2:]
bpy.ops.wm.read_factory_settings(use_empty=True); sc = bpy.context.scene
sc.render.engine = 'BLENDER_WORKBENCH'; sc.display.shading.light = 'FLAT'; sc.display.shading.color_type = 'SINGLE'; sc.display.shading.single_color = (0, 0, 0)
sc.world = bpy.data.worlds.new('w'); sc.display.shading.background_type = 'VIEWPORT'; sc.display.shading.background_color = (1, 1, 1)
sc.render.resolution_x = 300 * len(files) * 2; sc.render.resolution_y = 600; sc.view_settings.view_transform = 'Standard'
x = 0
for f in files:
    before = set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath='/tmp/refu/' + f); new = [o for o in bpy.data.objects if o not in before]
    ms = [o for o in new if o.type == 'MESH']; bpy.context.view_layer.update()
    P = np.concatenate([np.array([o.matrix_world @ v.co for v in o.data.vertices]) for o in ms]); lo, hi = P.min(0), P.max(0)
    s = 1.0 / (hi[2] - lo[2]); print(f, 'dims', (hi - lo).round(3), 'verts', len(P))
    for k in range(2):
        for o in ms:
            c = o.copy(); c.data = o.data; sc.collection.objects.link(c)
            c.matrix_world = (__import__('mathutils').Matrix.Translation(Vector((x + 0.5, 0, 0))) @ __import__('mathutils').Matrix.Rotation(k * 1.5708, 4, 'Z') @ __import__('mathutils').Matrix.Scale(s, 4) @ __import__('mathutils').Matrix.Translation(Vector((-(lo[0] + hi[0]) / 2, -(lo[1] + hi[1]) / 2, -lo[2]))) @ o.matrix_world)
        x += 1
    for o in new: bpy.data.objects.remove(o, do_unlink=True)
cam = bpy.data.objects.new('c', bpy.data.cameras.new('c')); sc.collection.objects.link(cam); sc.camera = cam
cam.data.type = 'ORTHO'; cam.data.ortho_scale = x * 1.0 * 1.0; cam.location = (x / 2, -10, 0.5); cam.rotation_euler = (1.5708, 0, 0)
sc.render.resolution_x = int(600 * x / 1.0 / 1.0 * 0.5) * 2 // 2; sc.render.resolution_y = 600 // 1 if False else int(sc.render.resolution_x / x * 1.0)
sc.render.filepath = out; bpy.ops.render.render(write_still=True)
