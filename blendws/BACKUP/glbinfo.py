import bpy, sys, numpy as np
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=sys.argv[1])
for o in bpy.context.scene.objects:
    if o.type == 'MESH':
        dg = bpy.context.evaluated_depsgraph_get()
        V = np.array([o.matrix_world @ v.co for v in o.data.vertices])
        print(o.name, o.parent.name if o.parent else None, len(o.data.vertices), [m.name for m in o.data.materials], V.min(0).round(3), V.max(0).round(3), [g.name for g in o.vertex_groups][:3], len(o.vertex_groups))
    elif o.type == 'ARMATURE':
        print('ARM', o.name, [(b.name, tuple(round(x, 3) for x in (o.matrix_world @ b.head_local))) for b in o.data.bones][:6])
