# shared helpers for the lean pipeline (bpy + numpy)
import bpy, numpy as np, json, os
RUGGED = {'macrodetails/caucasian-male-young': 0.75, 'macrodetails/caucasian-male-old': 0.25,
          'macrodetails/universal-male-young-averagemuscle-averageweight': 0.4, 'macrodetails/universal-male-young-maxmuscle-averageweight': 0.6,
          'chin/chin-width-incr': 0.6, 'chin/chin-prominent-incr': 0.35, 'chin/chin-height-incr': 0.2, 'head/head-square': 0.6, 'head/head-age-incr': 0.3,
          'eyebrows/eyebrows-trans-forward': 0.6, 'eyebrows/eyebrows-angle-down': 0.3, 'forehead/forehead-temple-decr': 0.3,
          'nose/nose-hump-incr': 0.35, 'nose/nose-scale-horiz-incr': 0.15, 'nose/nose-width1-incr': 0.2,
          'cheek/l-cheek-bones-incr': 0.5, 'cheek/r-cheek-bones-incr': 0.5, 'cheek/l-cheek-volume-decr': 0.3, 'cheek/r-cheek-volume-decr': 0.3,
          'mouth/mouth-scale-horiz-incr': 0.15, 'neck/neck-scale-horiz-incr': 0.3}
FEMALE = {'macrodetails/caucasian-female-young': 1.0, 'macrodetails/universal-female-young-averagemuscle-averageweight': 0.55,
          'macrodetails/universal-female-young-maxmuscle-averageweight': 0.45, 'cheek/l-cheek-bones-incr': 0.3, 'cheek/r-cheek-bones-incr': 0.3,
          'chin/chin-prominent-incr': 0.15, 'eyebrows/eyebrows-trans-forward': 0.2, 'nose/nose-scale-horiz-decr': 0.1}
PIECE = {'m_coat.003': 'belt', 'm_boots': 'boots', 'm_coat': 'coat', 'm_eye': 'eyes', 'm_hair': 'hair', 'm_hairc': 'hairc', 'm_mail': 'mail', 'm_pants': 'pants',
         'm_cloth': 'shirt', 'm_skin': 'skin'}
def reset(): bpy.ops.wm.read_factory_settings(use_empty=True)
def import_glb(path):
    """import a shipped (unpacked) body; returns (armature, {piece: mesh}). The shipped files have a named empty h_<piece> above
    each mesh: the mesh takes that name and goes straight under the rig (world transform kept); the empties are dropped."""
    before = set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=path)
    new = [o for o in bpy.data.objects if o not in before]; arm = next(o for o in new if o.type == 'ARMATURE'); P = {}
    meshes = [o for o in new if o.type == 'MESH' and o.vertex_groups]
    import struct
    raw = open(path, 'rb').read(); L = struct.unpack('<I', raw[12:16])[0]; J = json.loads(raw[20:20 + L])
    par = {}
    for nd in J['nodes']:
        for c in nd.get('children', []): par[c] = nd.get('name', '')
    bymesh = {'Mesh_%d' % nd['mesh']: par.get(i, '') for i, nd in enumerate(J['nodes']) if 'mesh' in nd}   # unnamed mesh nodes import as Mesh_<mesh index>
    names = {o: bymesh.get(o.data.name, bymesh.get(o.name, o.name)) for o in meshes}
    for o in meshes:
        mw = o.matrix_world.copy(); o.parent = arm; o.matrix_world = mw
    for o in [o for o in new if o not in meshes and o.type != 'ARMATURE']: bpy.data.objects.remove(o, do_unlink=True)
    for o in meshes:
        nm = names[o]; nm = nm[2:] if nm.startswith(('h_', 'm_')) else nm
        o.name = 'h_' + nm; o.data.name = 'h_' + nm; P[nm] = o
    return arm, P
def verts(o):
    a = np.empty(len(o.data.vertices) * 3, np.float32); o.data.vertices.foreach_get('co', a); return a.reshape(-1, 3)
def world_verts(o):
    M = np.array(o.matrix_world, np.float32); V = verts(o); return V @ M[:3, :3].T + M[:3, 3]
def bone_heads(arm):
    M = arm.matrix_world; return {b.name: np.array(M @ b.head_local, np.float32) for b in arm.data.bones}
def export(path, objs, arm, q=76):
    bpy.ops.object.select_all(action='DESELECT')
    for o in objs + [arm]: o.select_set(True)
    bpy.context.view_layer.objects.active = arm
    bpy.ops.export_scene.gltf(filepath=path, export_format='GLB', use_selection=True, export_apply=False, export_yup=True, export_texcoords=True, export_normals=True,
                              export_materials='EXPORT', export_animations=False, export_skins=True, export_image_format='WEBP', export_image_quality=q,
                              export_morph=True, export_morph_normal=False, export_extras=True)
    return path
