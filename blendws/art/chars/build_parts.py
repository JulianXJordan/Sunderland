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
import bpy, bmesh, common as K, mh, hairgen as HG, extras as X
from scipy.spatial import cKDTree
from mathutils import Vector
WS = '/home/claude/blendws'
def g(s): return 'female' if s == 'f' else 'male'
EARS = {'ears/l-ear-rot-backward': 0.6, 'ears/r-ear-rot-backward': 0.6, 'ears/l-ear-shape-pointed': 1.0, 'ears/r-ear-shape-pointed': 1.0, 'ears/l-ear-scale-vert-incr': 1.0, 'ears/r-ear-scale-vert-incr': 1.0,
        'ears/l-ear-scale-incr': 0.6, 'ears/r-ear-scale-incr': 0.6, 'ears/l-ear-wing-incr': 1.0, 'ears/r-ear-wing-incr': 1.0}
# face: head/face/ear targets (shape field) ; prop: height/limb targets (bone proportions only) ; build: default morph weights
RACES = {
    'highelf': dict(hairs={'m': ['F02_m'], 'f': ['F02_f']}, shave=1, feet=1, ear_amp=1.9, front=0.45, face=lambda s: dict(EARS, **{'cheek/l-cheek-bones-incr': 0.7, 'cheek/r-cheek-bones-incr': 0.7, 'nose/nose-scale-horiz-decr': 0.3, 'chin/chin-prominent-incr': 0.2,
                                                 'eyebrows/eyebrows-angle-up': 0.4, 'head/head-oval': 0.6}),
                    prop=lambda s: {'neck/neck-scale-vert-incr': 0.5, f'macrodetails/height/{g(s)}-young-averagemuscle-averageweight-maxheight': 0.6}, build={'slim': 0.55}, style={'m': [('long', 0.42)], 'f': [('long', 0.56)]}),
    'woodelf': dict(hairs={'m': ['F02_m', 'BR4_m'], 'f': ['F02_f', 'BR4_f']}, shave=1, ear_amp=1.9, front=0.35, face=lambda s: dict(EARS, **{'cheek/l-cheek-bones-incr': 0.5, 'cheek/r-cheek-bones-incr': 0.5, 'nose/nose-point-up': 0.3, 'eyebrows/eyebrows-angle-up': 0.3,
                                                 'chin/chin-triangle': 0.4}), prop=lambda s: {f'macrodetails/height/{g(s)}-young-averagemuscle-averageweight-maxheight': 0.25}, build={'slim': 0.45}, marks=['U07'], style={'m': [('long', 0.36), ('braids', 0.36)], 'f': [('long', 0.48), ('braids', 0.46)]}),
    'darkelf': dict(hairs={'m': ['F02_m'], 'f': ['F02_f']}, shave=1, ear_amp=2.1, front=0.3, face=lambda s: dict(EARS, **{'cheek/l-cheek-bones-incr': 0.8, 'cheek/r-cheek-bones-incr': 0.8, 'cheek/l-cheek-volume-decr': 0.5, 'cheek/r-cheek-volume-decr': 0.5,
                                                 'eyebrows/eyebrows-angle-up': 0.6, 'nose/nose-scale-horiz-decr': 0.2, 'chin/chin-prominent-incr': 0.3}), prop=lambda s: {}, build={'slim': 0.5}, style={'m': [('long', 0.38)], 'f': [('long', 0.52)]}),
    'dwarf': dict(hairs={'m': ['M04_m', 'B05L_m'], 'f': ['F07_f']}, face=lambda s: {'nose/nose-scale-horiz-incr': 0.6, 'nose/nose-volume-incr': 0.7, 'nose/nose-point-width-incr': 0.5, 'eyebrows/eyebrows-trans-forward': 0.8,
                                  'head/head-square': 0.6, 'head/head-scale-horiz-incr': 0.3, 'neck/neck-scale-horiz-incr': 0.8},
                  prop=lambda s: {f'macrodetails/height/{g(s)}-young-averagemuscle-averageweight-minheight': 1.0, 'armslegs/l-upperleg-scale-vert-decr': 0.8, 'armslegs/r-upperleg-scale-vert-decr': 0.8,
                                  'armslegs/l-lowerleg-scale-vert-decr': 0.8, 'armslegs/r-lowerleg-scale-vert-decr': 0.8, 'neck/neck-scale-vert-decr': 0.8},
                  build={'barrel': 1.0, 'brawn': 0.45, 'hulk': 0.4, 'heavy': 0.8}, build_f={'barrel': 0.9, 'brawn': 0.35, 'hulk': 0.25, 'heavy': 0.7},
                  style={'m': [('mane', 0.15), ('beard', 0.30)], 'f': [('long', 0.22), ('braids2', 0.46)]}),
    'orc': dict(hairs={'m': ['UC_m', 'B05_m'], 'f': ['UC_f', 'BR2_f']}, face=lambda s: {'head/head-square': 0.8, 'chin/chin-width-incr': 0.9, 'chin/chin-prominent-incr': 0.4, 'eyebrows/eyebrows-trans-forward': 1.0, 'eyebrows/eyebrows-angle-down': 0.6,
                                'nose/nose-width1-incr': 0.7, 'nose/nose-flaring-incr': 0.7, 'nose/nose-scale-horiz-incr': 0.6, 'nose/nose-point-width-incr': 0.6, 'nose/nose-trans-up': 0.3,
                                'mouth/mouth-scale-horiz-incr': 0.4, 'mouth/mouth-lowerlip-volume-incr': 0.5, 'neck/neck-scale-horiz-incr': 1.0, 'ears/l-ear-shape-pointed': 0.8,
                                'ears/r-ear-shape-pointed': 0.8, 'forehead/forehead-nubian-incr': 0.5},
                prop=lambda s: {f'macrodetails/height/{g(s)}-young-averagemuscle-averageweight-maxheight': 0.4, 'neck/neck-scale-vert-decr': 1.0}, extras=['tusks'],
                arms={'m': dict(prof=[1.1, 1.35, 1.45, 1.45, 1.8, 1.6, 1.3], hand=1.45, trap=0.0, muscle=1.6, out=0.85, fist=0.85, power=1), 'f': dict(prof=[1.06, 1.25, 1.32, 1.35, 1.6, 1.45, 1.22], hand=1.3, trap=0.0, muscle=1.3, out=0.7, fist=0.85, power=1)}, fit='orc',
                build={'brawn': 1.0, 'hulk': 0.6, 'heavy': 0.3}, build_f={'brawn': 0.7, 'hulk': 0.4, 'heavy': 0.25}, marks=['U05'], feet=1, wide=1.12,
                style={'m': [('undercut', 0), ('knot', 0), ('backbraid', 0.32), ('beard', 0.14)], 'f': [('undercut', 0), ('knot', 0), ('braids2', 0.34)]}),
    'halfling': dict(hairs={'m': ['CU_m'], 'f': ['CL_f']}, shave=1, face=lambda s: {'head/head-round': 1.0, 'head/head-fat-incr': 0.7, 'head/head-scale-horiz-incr': 0.25, 'cheek/l-cheek-volume-incr': 1.0, 'cheek/r-cheek-volume-incr': 1.0, 'cheek/l-cheek-bones-decr': 0.4, 'cheek/r-cheek-bones-decr': 0.4, 'chin/chin-prominent-decr': 0.4, 'chin/chin-width-incr': 0.3, 'mouth/mouth-dimples-in': 0.5, 'nose/nose-point-up': 0.5,
                                     'nose/nose-scale-vert-decr': 0.3, 'ears/l-ear-shape-pointed': 0.45, 'ears/r-ear-shape-pointed': 0.45, 'ears/l-ear-scale-incr': 0.4, 'ears/r-ear-scale-incr': 0.4},
                     prop=lambda s: {f'macrodetails/height/{g(s)}-young-averagemuscle-averageweight-minheight': 1.0, 'armslegs/l-lowerleg-scale-vert-decr': 0.3,
                                     'armslegs/r-lowerleg-scale-vert-decr': 0.3}, build={'heavy': 0.75, 'barrel': 0.25}, feet=1,
                     style={'m': [('curly', 0.07)], 'f': [('curly', 0.07), ('curlylong', 0.2)]}),
    # ---- batch 2 (refs: /home/claude/glbws/races "<Race> - Masculine|Feminine.glb", concept sheets refs/races/<Race>_<s>.webp)
    'tiefling': dict(hairs={'m': ['M04_m'], 'f': ['F02_f']}, feet=1, shave=1, amp={'ears/': 1.6}, extras=['ram_horns', 'devil_tail'],
                     face=lambda s: dict(EARS, **{'cheek/l-cheek-bones-incr': 0.8, 'cheek/r-cheek-bones-incr': 0.8, 'eyebrows/eyebrows-angle-up': 0.7, 'chin/chin-triangle': 0.3,
                                                  'nose/nose-hump-incr': 0.3, 'cheek/l-cheek-volume-decr': 0.4, 'cheek/r-cheek-volume-decr': 0.4}),
                     prop=lambda s: {f'macrodetails/height/{g(s)}-young-averagemuscle-averageweight-maxheight': 0.3}, build={'slim': 0.25, 'brawn': 0.2}, build_f={'slim': 0.4}),
    'dragonborn': dict(hairs={'m': [], 'f': []}, bald=1, feet=1, extras=['dragon_head', 'dragon_tail'], snout=0.14, bare='scales', marks=['scales'],
                       face=lambda s: {'ears/l-ear-scale-decr': 1.0, 'ears/r-ear-scale-decr': 1.0, 'nose/nose-scale-horiz-decr': 0.6, 'nose/nose-flaring-decr': 0.6, 'mouth/mouth-scale-horiz-incr': 0.6,
                                       'mouth/mouth-lowerlip-volume-decr': 0.8, 'mouth/mouth-upperlip-volume-decr': 0.8, 'chin/chin-prominent-decr': 0.5, 'eyebrows/eyebrows-trans-forward': 1.0,
                                       'head/head-scale-depth-incr': 0.4, 'forehead/forehead-trans-backward': 0.5, 'neck/neck-scale-horiz-incr': 1.0, 'neck/neck-scale-depth-incr': 0.6},
                       prop=lambda s: {f'macrodetails/height/{g(s)}-young-averagemuscle-averageweight-maxheight': 0.3, 'neck/neck-scale-vert-incr': 0.6},
                       build={'brawn': 0.7, 'hulk': 0.7, 'heavy': 0.3}, build_f={'brawn': 0.4, 'hulk': 0.35, 'heavy': 0.15}, wide=1.08),
    'goliath': dict(hairs={'m': [], 'f': []}, bald=1, feet=1, bare='tribal', marks=['tattoo', 'bald'],
                    face=lambda s: {'head/head-square': 0.9, 'chin/chin-width-incr': 1.0, 'chin/chin-prominent-incr': 0.6, 'eyebrows/eyebrows-trans-forward': 1.0, 'eyebrows/eyebrows-angle-down': 0.5,
                                    'forehead/forehead-nubian-incr': 0.6, 'nose/nose-scale-horiz-incr': 0.5, 'nose/nose-width1-incr': 0.5, 'neck/neck-scale-horiz-incr': 1.0, 'head/head-scale-horiz-incr': 0.2},
                    prop=lambda s: {f'macrodetails/height/{g(s)}-young-averagemuscle-averageweight-maxheight': 0.5, 'neck/neck-scale-vert-decr': 0.8},
                    arms={'m': dict(hand=1.45, muscle=1.6, out=0.85, fist=0.85, power=1), 'f': dict(hand=1.3, muscle=1.3, out=0.7, fist=0.85, power=1)}, fit='goliath', build={'brawn': 0.95, 'hulk': 0.5, 'heavy': 0.3, 'barrel': 0.25}, build_f={'brawn': 0.7, 'hulk': 0.35, 'heavy': 0.25, 'barrel': 0.15}, wide=1.12),
    'gnome': dict(hairs={'m': ['CU_m', 'B05L_m'], 'f': ['CL_f']}, amp={'nose/': 3.2, 'ears/': 1.4, 'head/': 2.6}, extras=['goggles'],
                  face=lambda s: {'nose/nose-scale-horiz-incr': 1.0, 'nose/nose-volume-incr': 1.0, 'nose/nose-point-width-incr': 1.0, 'nose/nose-scale-vert-incr': 0.6, 'nose/nose-scale-depth-incr': 0.6,
                                  'head/head-scale-horiz-incr': 0.9, 'head/head-scale-vert-incr': 0.9, 'head/head-scale-depth-incr': 0.9, 'head/head-round': 0.7, 'cheek/l-cheek-volume-incr': 0.7, 'cheek/r-cheek-volume-incr': 0.7,
                                  'eyes/l-eye-scale-incr': 0.6, 'eyes/r-eye-scale-incr': 0.6, 'ears/l-ear-shape-pointed': 1.0, 'ears/r-ear-shape-pointed': 1.0, 'ears/l-ear-scale-incr': 0.6, 'ears/r-ear-scale-incr': 0.6, 'ears/l-ear-rot-backward': 0.5, 'ears/r-ear-rot-backward': 0.5},
                  prop=lambda s: {f'macrodetails/height/{g(s)}-young-averagemuscle-averageweight-minheight': 1.0, 'armslegs/l-upperleg-scale-vert-decr': 0.6, 'armslegs/r-upperleg-scale-vert-decr': 0.6,
                                  'armslegs/l-lowerleg-scale-vert-decr': 0.6, 'armslegs/r-lowerleg-scale-vert-decr': 0.6, 'neck/neck-scale-vert-decr': 0.6},
                  build={'heavy': 0.35, 'slim': 0.1}),
    'goblin': dict(hairs={'m': [], 'f': ['BR2_f']}, bald={'m': 1, 'f': 0}, feet=1, shave=1, amp={'nose/': 2.6}, extras=['goblin_ears'], marks={'m': ['bald'], 'f': []},
                   face=lambda s: {'nose/nose-scale-depth-incr': 1.0, 'nose/nose-trans-forward': 1.0, 'nose/nose-point-down': 0.8, 'nose/nose-scale-vert-incr': 0.7, 'nose/nose-scale-horiz-decr': 0.4, 'nose/nose-hump-incr': 0.5,
                                   'head/head-scale-horiz-incr': 0.8, 'head/head-scale-vert-incr': 0.7, 'head/head-scale-depth-incr': 0.6, 'head/head-invertedtriangular': 0.8, 'chin/chin-triangle': 0.8, 'chin/chin-prominent-incr': 0.5,
                                   'mouth/mouth-scale-horiz-incr': 1.0, 'mouth/mouth-angles-up': 0.8, 'cheek/l-cheek-bones-incr': 1.0, 'cheek/r-cheek-bones-incr': 1.0, 'cheek/l-cheek-volume-decr': 0.6, 'cheek/r-cheek-volume-decr': 0.6,
                                   'eyes/l-eye-scale-incr': 0.8, 'eyes/r-eye-scale-incr': 0.8, 'eyebrows/eyebrows-angle-up': 0.5, 'neck/neck-scale-horiz-decr': 0.8},
                   prop=lambda s: {f'macrodetails/height/{g(s)}-young-averagemuscle-averageweight-minheight': 0.7, 'armslegs/l-lowerarm-scale-vert-incr': 1.0, 'armslegs/r-lowerarm-scale-vert-incr': 1.0,
                                   'armslegs/l-upperarm-scale-vert-incr': 0.6, 'armslegs/r-upperarm-scale-vert-incr': 0.6, 'armslegs/l-upperleg-scale-vert-decr': 0.5, 'armslegs/r-upperleg-scale-vert-decr': 0.5, 'neck/neck-scale-vert-incr': 0.4},
                   build={'slim': 0.9}),
    # ---- batch 3 (these rids also have legacy whole-body assets; the parts replace them only if Julian approves)
    'aasimar': dict(hairs={'m': ['F02_m'], 'f': ['F02_f']}, feet=1, shave=1, extras=['halo'],
                    face=lambda s: {'cheek/l-cheek-bones-incr': 0.6, 'cheek/r-cheek-bones-incr': 0.6, 'nose/nose-scale-horiz-decr': 0.3, 'eyebrows/eyebrows-angle-up': 0.2, 'chin/chin-prominent-incr': 0.2, 'head/head-oval': 0.4},
                    prop=lambda s: {f'macrodetails/height/{g(s)}-young-averagemuscle-averageweight-maxheight': 0.3}, build={'slim': 0.3}, build_f={'slim': 0.5}),
    'halfelf': dict(hairs={'m': ['M04_m'], 'f': ['BR4_f']}, shave=1, ear_amp=2.0, front=0.3,
                    face=lambda s: dict({k: v * 0.9 for k, v in EARS.items()}, **{'cheek/l-cheek-bones-incr': 0.4, 'cheek/r-cheek-bones-incr': 0.4, 'eyebrows/eyebrows-angle-up': 0.2}),
                    prop=lambda s: {f'macrodetails/height/{g(s)}-young-averagemuscle-averageweight-maxheight': 0.15}, build={'slim': 0.2}, build_f={'slim': 0.35}),
    'halforc': dict(hairs={'m': ['UC_m'], 'f': ['UC_f', 'BR2_f']}, feet=1, extras=['tusks'], marks=['U05'], wide=1.06,
                    face=lambda s: {'head/head-square': 0.5, 'chin/chin-width-incr': 0.6, 'chin/chin-prominent-incr': 0.3, 'eyebrows/eyebrows-trans-forward': 0.7, 'eyebrows/eyebrows-angle-down': 0.4,
                                    'nose/nose-width1-incr': 0.4, 'nose/nose-flaring-incr': 0.4, 'nose/nose-scale-horiz-incr': 0.4, 'mouth/mouth-lowerlip-volume-incr': 0.3, 'neck/neck-scale-horiz-incr': 0.7,
                                    'ears/l-ear-shape-pointed': 0.9, 'ears/r-ear-shape-pointed': 0.9, 'ears/l-ear-scale-vert-incr': 0.6, 'ears/r-ear-scale-vert-incr': 0.6},
                    prop=lambda s: {f'macrodetails/height/{g(s)}-young-averagemuscle-averageweight-maxheight': 0.25, 'neck/neck-scale-vert-decr': 0.6},
                    arms={'m': dict(hand=1.3, muscle=1.6, out=0.85, fist=0.85, power=1), 'f': dict(hand=1.2, muscle=1.3, out=0.7, fist=0.85, power=1)}, fit='halforc', build={'brawn': 0.7, 'hulk': 0.4, 'heavy': 0.2}, build_f={'brawn': 0.5, 'hulk': 0.25, 'heavy': 0.15}),
    'duergar': dict(hairs={'m': ['B05L_m'], 'f': ['BR2_f']}, bald={'m': 1, 'f': 0}, marks={'m': ['bald'], 'f': []},
                    face=lambda s: {'nose/nose-scale-horiz-incr': 0.6, 'nose/nose-volume-incr': 0.6, 'nose/nose-hump-incr': 0.6, 'eyebrows/eyebrows-trans-forward': 1.0, 'eyebrows/eyebrows-angle-down': 0.8,
                                    'head/head-square': 0.6, 'forehead/forehead-nubian-incr': 0.5, 'cheek/l-cheek-volume-decr': 0.5, 'cheek/r-cheek-volume-decr': 0.5, 'neck/neck-scale-horiz-incr': 0.9,
                                    'ears/l-ear-shape-pointed': 0.5, 'ears/r-ear-shape-pointed': 0.5},
                    prop=lambda s: {f'macrodetails/height/{g(s)}-young-averagemuscle-averageweight-minheight': 1.0, 'armslegs/l-upperleg-scale-vert-decr': 0.8, 'armslegs/r-upperleg-scale-vert-decr': 0.8,
                                    'armslegs/l-lowerleg-scale-vert-decr': 0.8, 'armslegs/r-lowerleg-scale-vert-decr': 0.8, 'neck/neck-scale-vert-decr': 0.8},
                    arms={'m': dict(hand=1.3, muscle=1.6, out=0.85, fist=0.85, power=1), 'f': dict(hand=1.2, muscle=1.3, out=0.7, fist=0.85, power=1)}, fit='duergar', build={'barrel': 0.8, 'brawn': 0.65, 'hulk': 0.35, 'heavy': 0.4}, build_f={'barrel': 0.7, 'brawn': 0.5, 'hulk': 0.25, 'heavy': 0.35}),
    'firbolg': dict(hairs={'m': ['M04_m', 'B05L_m'], 'f': ['BR4_f']}, feet=1, amp={'nose/': 1.8}, extras=['firbolg_ears'], wide=1.08,
                    face=lambda s: {'nose/nose-scale-horiz-incr': 1.0, 'nose/nose-volume-incr': 1.0, 'nose/nose-point-width-incr': 1.0, 'nose/nose-flaring-incr': 0.8, 'nose/nose-hump-decr': 0.5,
                                    'nose/nose-trans-forward': 0.5, 'head/head-scale-horiz-incr': 0.4, 'head/head-fat-incr': 0.4, 'mouth/mouth-scale-horiz-incr': 0.3, 'eyebrows/eyebrows-trans-forward': 0.4,
                                    'ears/l-ear-scale-decr': 1.0, 'ears/r-ear-scale-decr': 1.0, 'neck/neck-scale-horiz-incr': 0.8},
                    prop=lambda s: {f'macrodetails/height/{g(s)}-young-averagemuscle-averageweight-maxheight': 0.4},
                    build={'heavy': 0.75, 'brawn': 0.3, 'hulk': 0.15, 'barrel': 0.45}, build_f={'heavy': 0.65, 'brawn': 0.2, 'hulk': 0.1, 'barrel': 0.35}),
    # ---- batch 4
    'fey': dict(hairs={'m': ['F02_m'], 'f': ['F02_f']}, shave=1, feet=1, ear_amp=2.3, front=0.35, extras=['fey_wings'],
                face=lambda s: dict(EARS, **{'cheek/l-cheek-bones-incr': 0.6, 'cheek/r-cheek-bones-incr': 0.6, 'nose/nose-scale-horiz-decr': 0.4, 'nose/nose-scale-vert-decr': 0.3, 'chin/chin-triangle': 0.5,
                                             'eyes/l-eye-scale-incr': 0.4, 'eyes/r-eye-scale-incr': 0.4, 'eyebrows/eyebrows-angle-up': 0.5, 'head/head-oval': 0.5}),
                prop=lambda s: {f'macrodetails/height/{g(s)}-young-averagemuscle-averageweight-minheight': 0.3, 'neck/neck-scale-vert-incr': 0.4}, build={'slim': 0.7}),
    'dhampir': dict(hairs={'m': ['M04_m'], 'f': ['F02_f']}, shave=1, ear_amp=1.4, extras=['fangs'], marks=['sunken'],
                    face=lambda s: dict({k: v * 0.6 for k, v in EARS.items()}, **{'cheek/l-cheek-bones-incr': 0.9, 'cheek/r-cheek-bones-incr': 0.9, 'cheek/l-cheek-volume-decr': 0.7, 'cheek/r-cheek-volume-decr': 0.7,
                                                                       'chin/chin-prominent-incr': 0.3, 'nose/nose-scale-horiz-decr': 0.3, 'eyebrows/eyebrows-angle-up': 0.4}),
                    prop=lambda s: {f'macrodetails/height/{g(s)}-young-averagemuscle-averageweight-maxheight': 0.2}, build={'slim': 0.75}),
    'revenant': dict(hairs={'m': ['F02_m'], 'f': ['F02_f']}, shave=1, marks=['stitch', 'sunken'],
                     face=lambda s: {'cheek/l-cheek-volume-decr': 1.0, 'cheek/r-cheek-volume-decr': 1.0, 'cheek/l-cheek-bones-incr': 1.0, 'cheek/r-cheek-bones-incr': 1.0, 'eyes/l-eye-bag-incr': 1.0, 'eyes/r-eye-bag-incr': 1.0,
                                     'eyes/l-eye-push1-in': 0.8, 'eyes/r-eye-push1-in': 0.8, 'forehead/forehead-temple-incr': 0.8, 'mouth/mouth-lowerlip-volume-decr': 0.8, 'mouth/mouth-upperlip-volume-decr': 0.8,
                                     'neck/neck-scale-horiz-decr': 0.8, 'nose/nose-scale-horiz-decr': 0.4},
                     prop=lambda s: {f'macrodetails/height/{g(s)}-young-averagemuscle-averageweight-maxheight': 0.15}, build={'slim': 1.0}),
    'emberkin': dict(hairs={'m': [], 'f': []}, bald=1, feet=1, extras=['flames'], marks=['cracks'], bare='cracks', ear_amp=1.6,
                     face=lambda s: dict({k: v * 0.8 for k, v in EARS.items()}, **{'cheek/l-cheek-bones-incr': 0.7, 'cheek/r-cheek-bones-incr': 0.7, 'eyebrows/eyebrows-angle-up': 0.6, 'chin/chin-prominent-incr': 0.3}),
                     prop=lambda s: {}, build={'slim': 0.3, 'brawn': 0.2}, build_f={'slim': 0.45}),
    'undine': dict(hairs={'m': ['F02_m'], 'f': ['F02_f']}, shave=1, feet=1, extras=['fins'], marks=['scales', 'noplate'], bare='scales',
                   face=lambda s: {'ears/l-ear-scale-decr': 1.0, 'ears/r-ear-scale-decr': 1.0, 'cheek/l-cheek-bones-incr': 0.6, 'cheek/r-cheek-bones-incr': 0.6, 'nose/nose-scale-horiz-decr': 0.5, 'nose/nose-flaring-decr': 0.5,
                                   'eyes/l-eye-scale-incr': 0.5, 'eyes/r-eye-scale-incr': 0.5, 'head/head-oval': 0.5},
                   prop=lambda s: {f'macrodetails/height/{g(s)}-young-averagemuscle-averageweight-maxheight': 0.2}, build={'slim': 0.45}),
    'shardborn': dict(hairs={'m': [], 'f': []}, bald=1, extras=['crystals'], marks=['facets'], bare='facets',
                      face=lambda s: {'ears/l-ear-scale-decr': 1.0, 'ears/r-ear-scale-decr': 1.0, 'nose/nose-scale-horiz-decr': 0.6, 'nose/nose-flaring-decr': 0.8, 'nose/nose-volume-decr': 0.5,
                                      'cheek/l-cheek-bones-incr': 1.0, 'cheek/r-cheek-bones-incr': 1.0, 'chin/chin-triangle': 0.6, 'mouth/mouth-lowerlip-volume-decr': 0.6, 'mouth/mouth-upperlip-volume-decr': 0.6, 'head/head-diamond': 0.6},
                      prop=lambda s: {f'macrodetails/height/{g(s)}-young-averagemuscle-averageweight-maxheight': 0.2}, build={'brawn': 0.3, 'slim': 0.2}),

    # ---- batch 5 (beast heads: snout field on the base head + extras; pelts/scales as whole-atlas overlays)
    'beastkin': dict(hairs={'m': [], 'f': []}, bald=1, feet=1, snout=(0.11, 0.38, 0.0), extras=['wolf_ears', 'wolf_tail'], marks=['fur'], bare='fur',
                     face=lambda s: {'ears/l-ear-scale-decr': 1.0, 'ears/r-ear-scale-decr': 1.0, 'nose/nose-scale-horiz-decr': 0.4, 'mouth/mouth-scale-horiz-incr': 0.6, 'mouth/mouth-lowerlip-volume-decr': 0.8, 'mouth/mouth-upperlip-volume-decr': 0.8, 'chin/chin-prominent-decr': 0.4, 'eyebrows/eyebrows-trans-forward': 0.8, 'head/head-scale-depth-incr': 0.4, 'neck/neck-scale-horiz-incr': 0.8}, prop=lambda s: {f'macrodetails/height/{g(s)}-young-averagemuscle-averageweight-maxheight': 0.2},
                     build={'brawn': 0.6, 'hulk': 0.5, 'heavy': 0.2}, build_f={'brawn': 0.35, 'hulk': 0.25, 'heavy': 0.1}),
    'felinari': dict(hairs={'m': [], 'f': []}, bald=1, feet=1, snout=(0.06, 0.28, 0.0), extras=['cat_ears', 'cat_tail'], marks=['spots'], bare='spots',
                     face=lambda s: {'ears/l-ear-scale-decr': 1.0, 'ears/r-ear-scale-decr': 1.0, 'nose/nose-scale-horiz-decr': 0.4, 'mouth/mouth-scale-horiz-incr': 0.6, 'mouth/mouth-lowerlip-volume-decr': 0.8, 'mouth/mouth-upperlip-volume-decr': 0.8, 'chin/chin-prominent-decr': 0.4, 'eyebrows/eyebrows-trans-forward': 0.8, 'head/head-scale-depth-incr': 0.4, 'neck/neck-scale-horiz-incr': 0.8}, prop=lambda s: {f'macrodetails/height/{g(s)}-young-averagemuscle-averageweight-maxheight': 0.15}, build={'slim': 0.55}),
    'kobold': dict(hairs={'m': [], 'f': []}, bald=1, feet=1, snout=(0.09, 0.32, 0.014), extras=['kobold_head', 'dragon_tail'], marks=['scales'], bare='scales',
                   face=lambda s: dict({'ears/l-ear-scale-decr': 1.0, 'ears/r-ear-scale-decr': 1.0, 'nose/nose-scale-horiz-decr': 0.4, 'mouth/mouth-scale-horiz-incr': 0.6, 'mouth/mouth-lowerlip-volume-decr': 0.8, 'mouth/mouth-upperlip-volume-decr': 0.8, 'chin/chin-prominent-decr': 0.4, 'eyebrows/eyebrows-trans-forward': 0.8, 'head/head-scale-depth-incr': 0.4, 'neck/neck-scale-horiz-incr': 0.8}, **{'head/head-scale-horiz-incr': 0.6, 'head/head-scale-vert-incr': 0.6, 'eyes/l-eye-scale-incr': 0.7, 'eyes/r-eye-scale-incr': 0.7}),
                   prop=lambda s: {f'macrodetails/height/{g(s)}-young-averagemuscle-averageweight-minheight': 0.8, 'armslegs/l-upperleg-scale-vert-decr': 0.5, 'armslegs/r-upperleg-scale-vert-decr': 0.5}, build={'slim': 0.6}),
    'minotaur': dict(hairs={'m': [], 'f': []}, bald=1, feet=1, snout=(0.11, 0.14, 0.0), extras=['bull_horns', 'nose_ring', 'bull_tail'], marks=['fur'], bare='fur', wide=1.12,
                     face=lambda s: dict({'ears/l-ear-scale-decr': 1.0, 'ears/r-ear-scale-decr': 1.0, 'nose/nose-scale-horiz-decr': 0.4, 'mouth/mouth-scale-horiz-incr': 0.6, 'mouth/mouth-lowerlip-volume-decr': 0.8, 'mouth/mouth-upperlip-volume-decr': 0.8, 'chin/chin-prominent-decr': 0.4, 'eyebrows/eyebrows-trans-forward': 0.8, 'head/head-scale-depth-incr': 0.4, 'neck/neck-scale-horiz-incr': 0.8}, **{'head/head-scale-horiz-incr': 0.8, 'nose/nose-scale-horiz-incr': 1.0, 'neck/neck-scale-horiz-incr': 1.0}),
                     prop=lambda s: {f'macrodetails/height/{g(s)}-young-averagemuscle-averageweight-maxheight': 0.5, 'neck/neck-scale-vert-decr': 1.0},
                     arms={'m': dict(hand=1.45, muscle=1.6, out=0.85, fist=0.85, power=1), 'f': dict(hand=1.3, muscle=1.3, out=0.7, fist=0.85, power=1)}, fit='minotaur', build={'brawn': 1.0, 'hulk': 0.6, 'heavy': 0.4, 'barrel': 0.3}, build_f={'brawn': 0.8, 'hulk': 0.4, 'heavy': 0.3, 'barrel': 0.2}),
    'saurian': dict(hairs={'m': [], 'f': []}, bald=1, feet=1, snout=(0.135, 0.3, 0.0), extras=['lizard_crest', 'croc_tail'], marks=['scales'], bare='scales',
                    face=lambda s: {'ears/l-ear-scale-decr': 1.0, 'ears/r-ear-scale-decr': 1.0, 'nose/nose-scale-horiz-decr': 0.4, 'mouth/mouth-scale-horiz-incr': 0.6, 'mouth/mouth-lowerlip-volume-decr': 0.8, 'mouth/mouth-upperlip-volume-decr': 0.8, 'chin/chin-prominent-decr': 0.4, 'eyebrows/eyebrows-trans-forward': 0.8, 'head/head-scale-depth-incr': 0.4, 'neck/neck-scale-horiz-incr': 0.8}, prop=lambda s: {f'macrodetails/height/{g(s)}-young-averagemuscle-averageweight-maxheight': 0.25, 'neck/neck-scale-vert-incr': 0.6},
                    build={'brawn': 0.5, 'hulk': 0.4, 'heavy': 0.1}, build_f={'brawn': 0.3, 'hulk': 0.2}),
}
KEEP = ('skin', 'eyes', 'hair', 'hairc')   # (feet are a base piece: barefoot races just show h_feet)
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
def bmesh_boundary_hops(o, n):
    """hops from the open boundary (0 at the edge) for every vertex, capped at n"""
    bm = bmesh.new(); bm.from_mesh(o.data); bm.verts.ensure_lookup_table(); hop = np.full(len(bm.verts), n, np.int32)
    fr = [v.index for v in bm.verts if v.is_boundary]
    for i in fr: hop[i] = 0
    k = 0
    while fr and k < n:
        k += 1; nx = []
        for i in fr:
            for e in bm.verts[i].link_edges:
                j = e.other_vert(bm.verts[i]).index
                if hop[j] > k: hop[j] = k; nx.append(j)
        fr = nx
    bm.free(); return hop
def set_shape(o, fn):
    """apply fn(world-space verts) -> new world verts to every shape key (the same displacement on each)"""
    M = np.array(o.matrix_world, np.float32); Mi = np.linalg.inv(M); W0 = K.world_verts(o); Dl = (fn(W0) - W0) @ Mi[:3, :3].T
    for kb in o.data.shape_keys.key_blocks:
        a = np.empty(len(kb.data) * 3, np.float32); kb.data.foreach_get('co', a); kb.data.foreach_set('co', (a.reshape(-1, 3) + Dl).ravel())
    o.data.update()
def fit_hair(P, Qf, body, bt, hz, R, G):
    """fallback hair per race (until the hair agent's parts land): the cap's open edge lies flat on the skin (no visible rim across the
    forehead); cards are lengthened / shortened below the ears, kept off the body, and moved behind long elf ears"""
    if 'hair' in P:
        hop = bmesh_boundary_hops(P['hair'], 2); t = np.clip(hop / 2.0, 0, 1)[:, None]
        Wc = K.world_verts(P['hair']); front = (Wc[:, 1] > Wc[:, 1].mean())[:, None]   # only the forehead rim lies flat; the crown keeps its volume
        def flat(W):
            d, i = bt.query(W); S = Qf[body][i]; f = np.where(front, 0.3 + 0.7 * t, 1.0); return S + (W - S) * f
        set_shape(P['hair'], flat)

def topknot(cap, like):
    """orc topknot: a bound knot of hair on the crown (rigid to the head); uses the cap material"""
    V = K.world_verts(cap); top = V[np.argmax(V[:, 2])]; bm = bmesh.new()
    for k, (dz, r) in enumerate(((0.03, 0.035), (0.075, 0.03), (0.11, 0.022))):
        g_ = bmesh.ops.create_uvsphere(bm, u_segments=10, v_segments=7, radius=r); bmesh.ops.translate(bm, verts=g_['verts'], vec=Vector((top[0], top[1] - 0.02 - 0.01 * k, top[2] + dz - 0.01)))
    me = bpy.data.meshes.new('r_x_topknot'); bm.to_mesh(me); bm.free(); o = bpy.data.objects.new('r_x_topknot', me); bpy.context.scene.collection.objects.link(o)
    me.materials.append(slot_mat())
    for n in [g_.name for g_ in like.vertex_groups]: o.vertex_groups.new(name=n)
    o.vertex_groups['head'].add(list(range(len(me.vertices))), 1.0, 'REPLACE')
    for p in me.polygons: p.use_smooth = True
    return o
def overlay_skin(o, kinds, Qf, G):
    """skin decals painted into a copy of the base skin atlas (the copy keeps the base UV mapping and becomes r_skin's own map; the
    runtime puts the same material on every skin mesh). Universal markings work on any race part: they are placed on the race-shaped
    face surface relative to the eyes. kinds: 'shave' (atlas stubble smoothed out below the eyes), 'U07' freckles (FH045/046),
    'U05' claw scars (FH041/042: three parallel slashes down the left cheek)"""
    mt0 = bpy.data.materials['m_skin']; img0 = next(n.image for n in mt0.node_tree.nodes if n.type == 'TEX_IMAGE' and 'col' in n.image.name)
    mp = next(n for n in mt0.node_tree.nodes if n.type == 'MAPPING'); sc = np.array(mp.inputs['Scale'].default_value[:2]); lo = np.array(mp.inputs['Location'].default_value[:2])
    Wd, Ht = img0.size; px = np.array(img0.pixels[:], np.float32).reshape(Ht, Wd, 4)
    me = o.data; uvl = me.uv_layers.active.data; Wv = K.world_verts(o)
    J = mh.skel()['joints']; ec = np.mean([Qf[J['eye.%s____head' % sd]].mean(0) for sd in ('L', 'R')], 0)
    rng = np.random.default_rng(11)
    shave = 'shave' in kinds
    face = (Wv[:, 1] > ec[1] - 0.05) & (np.abs(Wv[:, 0]) < 0.06) & (Wv[:, 2] < ec[2] - 0.004) & (Wv[:, 2] > ec[2] - 0.06)
    face &= ~((np.abs(Wv[:, 0]) < 0.012) & (Wv[:, 2] < ec[2] - 0.045))   # not on the lip line
    spots = Wv[face][rng.choice(int(face.sum()), size=min(int(face.sum()), 220), replace=True)] if 'U07' in kinds and face.any() else np.zeros((0, 3))
    spots = spots + rng.normal(0, 0.003, spots.shape) * [1, 0, 1]; rad = rng.uniform(0.0011, 0.0024, len(spots))
    # U05: three slashes on the character's left cheek (+x), from below the outer eye down toward the jaw, 9 mm apart
    whole = bool({'scales', 'cracks', 'facets', 'fur', 'spots'} & set(kinds))
    if whole:   # dragonborn: jittered 3D cell centres over the whole skin (head, neck, hands) -> scale edges
        lo_, hi_ = Wv.min(0) - 0.01, Wv.max(0) + 0.01; gs = 0.0085; gx = np.mgrid[lo_[0]:hi_[0]:gs, lo_[1]:hi_[1]:gs, lo_[2]:hi_[2]:gs * 0.8].reshape(3, -1).T
        gx = gx + rng.uniform(-0.3, 0.3, gx.shape) * gs; ctree = cKDTree(gx); cvar = rng.uniform(0.88, 1.06, len(gx))
        neck_y = float(G['neck'][1])
    claws = [((0.032 + 0.009 * k, ec[2] - 0.006 - 0.004 * k), (0.052 + 0.009 * k, ec[2] - 0.075 + 0.004 * k)) for k in range(3)] if 'U05' in kinds else []
    for poly in me.polygons:
        lis = list(poly.loop_indices)
        for a_, b_, c_ in ((lis[0], lis[i], lis[i + 1]) for i in range(1, len(lis) - 1)):
            ids = [me.loops[l].vertex_index for l in (a_, b_, c_)]; P3 = Wv[ids]
            if not (whole or 'bald' in kinds) and (P3[:, 2].min() < ec[2] - 0.16 or P3[:, 2].max() > ec[2] + 0.12 or P3[:, 1].max() < ec[1] - 0.13): continue   # the face only
            if not whole and P3[:, 2].max() < ec[2] - 0.16: continue
            UV = np.array([uvl[l].uv[:] for l in (a_, b_, c_)]) * sc + lo; X = UV * [Wd, Ht]
            x0, y0 = np.floor(X.min(0)).astype(int); x1, y1 = np.ceil(X.max(0)).astype(int)
            if x1 - x0 > 160 or y1 - y0 > 160: continue
            ys, xs = np.mgrid[max(0, y0):min(Ht, y1 + 1), max(0, x0):min(Wd, x1 + 1)]; pts = np.stack([xs + 0.5, ys + 0.5], -1).reshape(-1, 2)
            T = np.array([[X[1, 0] - X[0, 0], X[2, 0] - X[0, 0]], [X[1, 1] - X[0, 1], X[2, 1] - X[0, 1]]])
            if abs(np.linalg.det(T)) < 1e-9: continue
            bc = (np.linalg.inv(T) @ (pts - X[0]).T).T; w = np.c_[1 - bc.sum(1), bc]; inside = (w >= -0.02).all(1)
            if not inside.any(): continue
            Pp = w[inside] @ P3; yy = ys.reshape(-1)[inside]; xx = xs.reshape(-1)[inside]
            if whole:
                d_, i_ = ctree.query(Pp, k=2); edge = np.clip(1 - (d_[:, 1] - d_[:, 0]) / 0.0016, 0, 1); sk = np.array([0.8, 0.596, 0.478], np.float32)
                if 'cracks' in kinds:   # emberkin: charcoal skin split by glowing orange fissures
                    ed2 = np.clip(1 - (d_[:, 1] - d_[:, 0]) / 0.0006, 0, 1) * ((i_[:, 0] + i_[:, 1]) % 3 == 0); c = np.array([0.07, 0.055, 0.05])[None] * cvar[i_[:, 0]][:, None]   # sparse thin fissures on near-black
                    c = c * (1 - ed2[:, None]) + np.array([1.0, 0.42, 0.08])[None] * ed2[:, None]; px[yy, xx, :3] = c; continue
                if 'fur' in kinds or 'spots' in kinds:   # beast pelts: mottled fur, lighter muzzle/throat, leopard spots
                    c = sk[None] * (cvar[i_[:, 0]] ** 2)[:, None]
                    lt = (Pp[:, 1] > neck_y + 0.02) & (Pp[:, 2] < ec[2] - 0.03) & (Pp[:, 2] > ec[2] - 0.3) & (np.abs(Pp[:, 0]) < 0.045)
                    c[lt] = c[lt] * [1.35, 1.32, 1.25]
                    if 'spots' in kinds: c = c * np.where((cvar[i_[:, 0]] < 0.9) & (np.linalg.norm(Pp - gx[i_[:, 0]], axis=1) < 0.0042), 0.5, 1.0)[:, None]   # small round rosettes
                    px[yy, xx, :3] = np.clip(c, 0, 1); continue
                if 'facets' in kinds:   # shardborn: flat-shaded crystal facets with bright edges
                    c = sk[None] * (cvar[i_[:, 0]] ** 3)[:, None] * (1 + 0.5 * edge)[:, None]; px[yy, xx, :3] = np.clip(c, 0, 1); continue
                c = sk[None] * (cvar[i_[:, 0]] * (1 - 0.42 * edge))[:, None]
                if 'noplate' in kinds: px[yy, xx, :3] = px[yy, xx, :3] * 0.5 + c * 0.5; continue
                thr = (Pp[:, 2] < ec[2] - 0.09) & (Pp[:, 2] > ec[2] - 0.32) & (Pp[:, 1] > neck_y + 0.025) & (np.abs(Pp[:, 0]) < 0.05)   # throat plates
                plate = np.clip(1 - np.abs(((Pp[:, 2] * 70) % 1) - 0.5) / 0.08, 0, 1)
                c[thr] = (sk * [1.3, 1.25, 1.05])[None] * (1 - 0.3 * plate[thr])[:, None]
                px[yy, xx, :3] = c
            if 'bald' in kinds:   # scalp: any stubble / hairline in the atlas -> the skin median
                sk = np.array([0.8, 0.596, 0.478], np.float32); a = np.clip((Pp[:, 2] - (ec[2] + 0.035)) / 0.02, 0, 1) + np.clip((ec[1] - 0.06 - Pp[:, 1]) / 0.03, 0, 1) * (Pp[:, 2] > ec[2] - 0.08)
                a = np.clip(a, 0, 1)[:, None] * 0.9; px[yy, xx, :3] = px[yy, xx, :3] * (1 - a) + sk * a
            if 'tattoo' in kinds:   # goliath: chevrons across the brow + a line down over the left eye to the cheek, and scalp bands
                q = Pp; dz = q[:, 2] - ec[2]; ax = np.abs(q[:, 0]); a = np.zeros(len(q))
                for z0 in (0.045, 0.07, 0.095):
                    d = np.abs(dz - (z0 - ax * 0.55)); a = np.maximum(a, np.clip(1 - d / 0.0035, 0, 1) * (ax < 0.05) * (q[:, 1] > ec[1] - 0.05))
                d = np.abs(q[:, 0] - 0.034 - 0.08 * np.maximum(0, -dz)); a = np.maximum(a, np.clip(1 - d / 0.003, 0, 1) * (dz < 0.04) * (dz > -0.07) * (q[:, 1] > ec[1] - 0.03) * (np.abs(dz) > 0.012))
                c = px[yy, xx, :3]; px[yy, xx, :3] = c * (1 - 0.6 * a[:, None]) + np.array([0.18, 0.17, 0.2]) * 0.6 * a[:, None]
            if 'stitch' in kinds:   # revenant: a stitched seam round the throat and one down the left brow to the cheek
                q = Pp; a = np.zeros(len(q)); dz = q[:, 2] - ec[2]
                seam = [(np.abs(dz + 0.165) < 0.0022) * (q[:, 1] > ec[1] - 0.12), (np.abs(q[:, 0] - 0.04 - 0.1 * np.maximum(0, -dz)) < 0.0022) * (dz < 0.07) * (dz > -0.06) * (q[:, 1] > ec[1] - 0.04)]
                ticks = [(np.abs(((q[:, 0] * 130) % 1) - 0.5) < 0.12) * (np.abs(dz + 0.165) < 0.006) * (q[:, 1] > ec[1] - 0.12), (np.abs(((dz * 130) % 1) - 0.5) < 0.12) * (np.abs(q[:, 0] - 0.04 - 0.1 * np.maximum(0, -dz)) < 0.006) * (dz < 0.07) * (dz > -0.06) * (q[:, 1] > ec[1] - 0.04)]
                for m_ in seam + ticks: a = np.maximum(a, m_)
                c = px[yy, xx, :3]; px[yy, xx, :3] = c * (1 - 0.75 * a[:, None]) + np.array([0.22, 0.12, 0.12]) * 0.75 * a[:, None]
            if 'sunken' in kinds:   # revenant: dark hollows round the eyes and under the cheekbones
                q = Pp; dz = q[:, 2] - ec[2]; ax = np.abs(q[:, 0])
                a = np.exp(-((ax - 0.032) ** 2 + (dz + 0.004) ** 2) / 0.00025) * 0.55 + np.exp(-((ax - 0.045) ** 2 + (dz + 0.045) ** 2) / 0.0003) * 0.35
                px[yy, xx, :3] = px[yy, xx, :3] * (1 - a[:, None] * 0.6) + np.array([0.25, 0.22, 0.28]) * (a[:, None] * 0.6)
            if shave:   # stubble -> the skin median, below the eyes (lips kept)
                sk = np.array([0.8, 0.596, 0.478], np.float32); c = px[yy, xx, :3]
                lips = (c[:, 0] / (c[:, 1] + 1e-3) > 1.55) & (c.sum(1) > 1.3); dark = 0.88 * (Pp[:, 2] < ec[2] - 0.02) * ~lips
                px[yy, xx, :3] = c * (1 - dark[:, None]) + sk * dark[:, None]
            if len(spots):
                d = np.linalg.norm(Pp[:, None, :] - spots[None], axis=2) / rad[None]; a = np.clip(1.4 - d.min(1), 0, 1) * 0.85
                px[yy, xx, :3] = px[yy, xx, :3] * (1 - a[:, None]) + np.array([0.33, 0.17, 0.09]) * a[:, None]
            if claws and (Pp[:, 1] > ec[1] - 0.09).any():
                a_in = np.zeros(len(Pp)); a_ed = np.zeros(len(Pp)); q = Pp[:, [0, 2]]
                for p0, p1 in claws:
                    p0 = np.array(p0); p1 = np.array(p1); dv = p1 - p0; t = np.clip(((q - p0) @ dv) / (dv @ dv), 0, 1)
                    d = np.linalg.norm(q - (p0 + t[:, None] * dv), axis=1); wdt = 0.0032 * (0.35 + np.sin(np.pi * t) * 0.65)
                    a_in = np.maximum(a_in, np.clip(1 - d / wdt, 0, 1)); a_ed = np.maximum(a_ed, np.clip(1 - np.abs(d - wdt) / 0.0016, 0, 1))
                front = Pp[:, 1] > ec[1] - 0.09; a_in *= front; a_ed *= front
                c = px[yy, xx, :3]; c = c * (1 - 0.7 * a_ed[:, None]) + np.array([0.38, 0.14, 0.12]) * 0.7 * a_ed[:, None]
                px[yy, xx, :3] = c * (1 - 0.85 * a_in[:, None]) + np.array([0.98, 0.78, 0.72]) * 0.85 * a_in[:, None]
    if whole:   # the plain skin patch (bare arms, feet, skin-coloured extras) takes the overlay's base colour
        import extras as X_; pu = np.array(X_.SKIN_UV) * sc + lo; cx_, cy_ = int(pu[0] * Wd), int(pu[1] * Ht)
        px[max(0, cy_ - 8):cy_ + 8, max(0, cx_ - 8):cx_ + 8, :3] = [0.07, 0.055, 0.05] if 'cracks' in kinds else [0.8, 0.596, 0.478]
    img = bpy.data.images.new('race_skin_' + '_'.join(sorted(kinds)), Wd, Ht); img.pixels = px.ravel().tolist()
    if {'scales', 'cracks', 'facets', 'fur', 'spots'} & set(kinds): img.scale(Wd // 2, Ht // 2)   # flat-colour scale pattern: half-size atlas (merge-gate size)
    img.pack()
    mt = mt0.copy(); mt.name = 'm_skin_race'
    for n in mt.node_tree.nodes:
        if n.type == 'TEX_IMAGE' and 'col' in n.image.name: n.image = img
    for n in [n for n in mt.node_tree.nodes if n.type == 'TEX_IMAGE' and 'nrm' in n.image.name]: mt.node_tree.nodes.remove(n)   # the runtime keeps the base normal map
    me.materials.clear(); me.materials.append(mt)
def build(rid, s):
    R = RACES[rid]; name = 'race_%s_%s' % (rid, s); ps = lambda v: v[s] if isinstance(v, dict) and s in v else v
    bpy.ops.wm.open_mainfile(filepath='%s/art/build/base_%s.blend' % (WS, s))
    arm = next(o for o in bpy.data.objects if o.type == 'ARMATURE'); G = K.bone_heads(arm)
    P = {o.name[2:]: o for o in bpy.data.objects if o.type == 'MESH'}
    X.SKIN_UV = tuple(float(v) for v in np.array([l.uv[:] for l in P['bare'].data.uv_layers.active.data]).mean(0))   # the plain skin patch differs per base
    bw = R.get('build_f', R.get('build', {})) if s == 'f' else R.get('build', {})
    def morphed(o):   # world verts with the race's default build blended in (hair rests on the clothed, built body)
        kb = o.data.shape_keys.key_blocks; b0 = np.empty(len(kb[0].data) * 3, np.float32); kb[0].data.foreach_get('co', b0); acc = b0.copy()
        for k_, w_ in bw.items():
            if k_ in kb: a_ = np.empty_like(b0); kb[k_].data.foreach_get('co', a_); acc += w_ * (a_ - b0)
        M = np.array(o.matrix_world, np.float32); return acc.reshape(-1, 3) @ M[:3, :3].T + M[:3, 3]
    proxy = np.concatenate([morphed(P[k]) for k in ('shirt', 'bare') if k in P])
    for k, o in list(P.items()):
        if k not in KEEP + (('bare',) if R.get('bare') or R.get('arms') else ()) + (('shirt', 'coat', 'mail') if R.get('fit') and not os.environ.get('NOFIT') else ()): bpy.data.objects.remove(o, do_unlink=True); del P[k]
    bm = K.FEMALE if s == 'f' else K.RUGGED; _, body = mh.base_obj(); W = mh.weights()
    V0 = mh.morph(bm); Vf = mh.morph(dict(bm, **R['face'](s)))
    Q0 = mh.pose_to(V0, G)[body]; D = mh.pose_to(Vf, G, Vref=V0)[body] - Q0
    if R.get('ear_amp'):   # the MakeHuman ear targets are subtle: exaggerate the ear region for elves so the points read at game distance
        T = mh.targets(); ei = np.unique(np.concatenate([T['targets/ears/%s-ear-%s.index' % (sd, k)] for sd in ('l', 'r') for k in ('shape-pointed', 'scale-vert-incr', 'wing-incr')]).astype(np.int64))
        Vfx = Vf.copy(); Vfx[ei] = V0[ei] + (Vf[ei] - V0[ei]) * R['ear_amp']; D = mh.pose_to(Vfx, G, Vref=V0)[body] - Q0
    if R.get('amp'):   # batch 2: exaggerate any target region (prefix -> factor) of the race face: goblin/gnome noses, tiefling ears
        T = mh.targets(); fd = R['face'](s); Vfx = Vf.copy()
        for pre, fa in R['amp'].items():
            ks = [k for k in fd if k.startswith(pre)]
            if not ks: continue
            ii = np.unique(np.concatenate([T['targets/%s.index' % k] for k in ks]).astype(np.int64)); Vfx[ii] = V0[ii] + (Vf[ii] - V0[ii]) * fa
        Vf = Vfx; D = mh.pose_to(Vf, G, Vref=V0)[body] - Q0
    hw = (W[:, mh.NAMES.index('head')] + W[:, mh.NAMES.index('neck')] * 0.5)[body]; D *= np.clip(hw * 1.5, 0, 1)[:, None]   # head/face/ears only
    tree = cKDTree(Q0)
    for k, o in P.items():
        M = np.array(o.matrix_world, np.float32); Mi = np.linalg.inv(M); Wv = K.world_verts(o)
        d, i = tree.query(Wv, k=4); w = 1.0 / (d + 1e-4); w /= w.sum(1, keepdims=True); Dv = (D[i] * w[..., None]).sum(1); Dl = Dv @ Mi[:3, :3].T
        for kb in o.data.shape_keys.key_blocks:
            a = np.empty(len(kb.data) * 3, np.float32); kb.data.foreach_get('co', a); kb.data.foreach_set('co', (a.reshape(-1, 3) + Dl).ravel())
        o.data.update(); o.name = 'r_' + k; o.data.name = 'r_' + k
        if k == 'skin' and (R.get('marks') or (s == 'm' and R.get('shave'))): pass   # keeps m_skin until overlay_skin swaps in the race copy
        else: o.data.materials.clear(); o.data.materials.append(slot_mat())   # the runtime swaps in the base instance's material (a textured
                                                                        # stand-in keeps the exporter writing the UVs)
    objs = list(P.values())
    Qf = mh.pose_to(Vf, G, Vref=V0); hz = float(G['head'][2]); bt = cKDTree(Qf[body])
    ec = [Qf[mh.skel()['joints']['eye.%s____head' % sd]].mean(0) if 'eye.%s____head' % sd in mh.skel()['joints'] else None for sd in ('L', 'R')]
    fit_hair(P, Qf, body, bt, hz, R, G)
    # head landmarks (posed race head) for the batch-2 extras and fields
    T_ = mh.targets(); W_ = mh.weights(); hwv = W_[:, mh.NAMES.index('head')]; Bm = np.zeros(len(Qf), bool); Bm[body] = True
    ei_ = T_['targets/ears/l-ear-shape-pointed.index'].astype(np.int64); eyc = np.mean([Qf[mh.skel()['joints']['eye.%s____head' % sd]].mean(0) for sd in ('L', 'R')], 0)
    Hd = Bm & (hwv > 0.6); band_ = Hd & (np.abs(Qf[:, 2] - (eyc[2] + 0.06)) < 0.012); yb = Qf[band_, 1]
    mth = np.mean([Qf[mh.skel()['joints'][j + '____head']].mean(0) for j in ('oris01', 'oris05', 'oris03.L', 'oris03.R')], 0)
    Hl = {'mouth': mth, 'eye': eyc, 'ear': Qf[ei_].mean(0), 'hc': np.array([0, (yb.max() + yb.min()) / 2, eyc[2]]), 'rx': float(np.abs(Qf[band_, 0]).max()), 'ry': float((yb.max() - yb.min()) / 2)}
    if R.get('snout'):
        sn = R['snout']; fld = X.snout_field(Hl, *(sn if isinstance(sn, tuple) else (sn,))); set_shape(P['skin'], fld); set_shape(P['skin'], X.ears_flat(Hl))
        fld(K.world_verts(P['skin'])); X.smooth_region(P['skin'], np.clip(fld.g * 1.6, 0, 1), iters=R.get('smooth', 16))   # muzzle: human lips/brows/nose smoothed away
    ov = list(ps(R.get('marks', ()))) + (['shave'] if s == 'm' and R.get('shave') else [])
    if ov: overlay_skin(P['skin'], ov, Qf, G)
    elif 'skin' in P: P['skin'].data.materials.clear(); P['skin'].data.materials.append(slot_mat())
    if R.get('arms') and not os.environ.get('NOARMS'):   # heavy-race arm mass (reference silhouettes) + smoother shoulder/elbow skin weights
        am = R['arms']; am = am[s] if isinstance(am, dict) and s in am else am
        pr = lambda t, a=am: np.interp(t, [0.0, 0.25, 0.6, 1.0, 1.3, 1.7, 2.0], a.get('prof', [1] * 7))
        if R.get('fit') and not os.environ.get('NOFIT'):   # second pass: fit to the reference mesh's arm profile; the procedural profile is then only muscle detail + hands
            X.FADE0 = 0.05; X.arm_key_profile(P['bare'], G)   # build morphs off the arms (the base hulk leaves an elbow step); the fit supplies the mass
            lg = {}; X.arm_fit(P, bw, json.load(open('%s/art/build/refprof/%s_%s.json' % (WS, R['fit'], s))), None, log=lg); print('[part] arm fit', lg)
            pr = lambda t: np.ones_like(t)
        X.arm_bulk(P['bare'], G, pr, trap=am.get('trap', 0), muscle=am.get('muscle', 1.0)); X.arm_bulk(P['skin'], G, pr, hand_scale=am.get('hand', 1.0), muscle=am.get('muscle', 1.0))
        X.smooth_arm_weights(P['bare'], G=G); X.smooth_arm_weights(P['skin'], G=G)
        if not R.get('bare'): X.shade_uv(P['bare'], X.face_tone(P['skin']) * np.array(am.get('tone', (0.88, 0.88, 0.8))), am.get('shade', 1.6))   # the face's own tone + muscle definition
        if am.get('fist'): X.fist_key(P['skin'], G)   # muscle definition (groove/bulge shading)
    if R.get('bare'):
        mt0 = bpy.data.materials['m_skin']; img0 = next(n.image for n in mt0.node_tree.nodes if n.type == 'TEX_IMAGE' and 'col' in n.image.name)
        mp = next(n for n in mt0.node_tree.nodes if n.type == 'MAPPING'); uvp = np.array(X.SKIN_UV) * np.array(mp.inputs['Scale'].default_value[:2]) + np.array(mp.inputs['Location'].default_value[:2])
        Wd, Ht = img0.size; px = np.array(img0.pixels[:], np.float32).reshape(Ht, Wd, 4); c = px[int(np.clip(uvp[1], 0, .999) * Ht), int(np.clip(uvp[0], 0, .999) * Wd), :3]
        if R['bare'] in ('scales', 'fur', 'spots', 'facets'): c = np.array([0.8, 0.596, 0.478])
        elif R['bare'] == 'tribal': c = X.face_tone(P['skin']) * np.array([0.88, 0.88, 0.8])   # the face's tone (as the fitted heavy arms)   # the face atlas reads darker than its plain patch: match the face   # whole-atlas overlays are drawn in the skin median
        X.bare_marks(P['bare'], R['bare'], c)
    # hair now comes from the hairstyle library (build_hair.py): drop the base fallback hair from the part, record the styles + head fit
    for k in ('hair', 'hairc'): bpy.data.objects.remove(P[k], do_unlink=True); del P[k]
    objs = [o for o in objs if o.name in {x.name for x in bpy.data.objects}] if False else list(P.values())
    hairfit = head_fit(mh.pose_to(V0, G), Qf, G)
    grp = [g_.name for g_ in objs[0].vertex_groups]
    for ex in R.get('extras', ()):
        if ex == 'tusks': continue
        import inspect; fn = getattr(X, ex); av = {'H': Hl, 'G': G, 'groups': grp, 'k': 1.0 if s == 'm' else 0.88}
        new = fn(**{a: av[a] for a in inspect.signature(fn).parameters})
        for t in new: t.parent = arm; mm = t.modifiers.new('arm', 'ARMATURE'); mm.object = arm; objs.append(t)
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
    wide = R.get('wide', 1.0)
    sc = {k: round(min(1.12, max(0.92, v / H * (wide if k.startswith('clav') else 1))) if k in lat else min(1.2, max(0.8, v / H)), 4) for k, v in sc.items()}; hip = min(1.2, max(0.8, hip / H))
    json.dump({'scale': sc, 'hips': round(hip, 4), 'height': round(H, 4), 'morph': R.get('build_f', R.get('build', {})) if s == 'f' else R.get('build', {}), 'feet': R.get('feet', 0), 'hairs': R['hairs'][s], 'hairfit': hairfit, 'bald': int(bool(ps(R.get('bald', 0)))), 'armsOut': (ps(R['arms']) or {}).get('out', 0) if R.get('arms') else 0, 'fist': (ps(R['arms']) or {}).get('fist', 0) if R.get('arms') else 0, 'power': (ps(R['arms']) or {}).get('power', 0) if R.get('arms') else 0}, open('%s/art/build/%s.rc.json' % (WS, name), 'w'))
    p = K.export('%s/game_assets/chars/%s.glb' % (WS, name), objs, arm)
    print('[part] exported', p, os.path.getsize(p), 'hips', round(hip, 3), 'legs', sc['shin.L'], sc['foot.L'])
def head_fit(Q0, Qf, G):
    """race head vs base head (MakeHuman, posed): scale + shift about the base head centre for the scalp (above the eyes) and the jaw
    (below the mouth, front), in glTF axes (x, z, -y) -- the runtime folds it into the hairstyle meshes' bind matrices"""
    W = mh.weights(); hw = W[:, mh.NAMES.index('head')]; J = mh.skel()['joints']; _, body = mh.base_obj(); B = np.zeros(len(Q0), bool); B[body] = True
    eye = np.mean([Q0[J['eye.%s____head' % sd]].mean(0) for sd in ('L', 'R')], 0)
    out = {}
    for key, m in (('scalp', B & (hw > 0.6) & (Q0[:, 2] > eye[2] + 0.01)), ('jaw', B & (hw > 0.6) & (Q0[:, 2] < eye[2] - 0.05) & (Q0[:, 1] > eye[1] - 0.07))):
        a, b = Q0[m], Qf[m]; c = a.mean(0); s_ = np.ptp(b, 0) / np.maximum(np.ptp(a, 0), 1e-4); t = b.mean(0) - c
        s_ = np.clip(s_, 0.85, 1.4)
        out[key] = {'c': [round(float(c[0]), 4), round(float(c[2]), 4), round(float(-c[1]), 4)], 's': [round(float(s_[0]), 4), round(float(s_[2]), 4), round(float(s_[1]), 4)],
                    't': [round(float(t[0]), 4), round(float(t[2]), 4), round(float(-t[1]), 4)]}
    return out
def hair_style(R, s, P, Qf, body, G, proxy, arm):
    """fallback hair per race sheet (see hairgen.py): new r_hairc (cards, braids, beard), re-UV'd cap, optional bun"""
    J = mh.skel()['joints']; eye = np.mean([Qf[J['eye.%s____head' % sd]].mean(0) for sd in ('L', 'R')], 0)
    mouth = np.mean([Qf[J[j + '____head']].mean(0) for j in ('oris01', 'oris05', 'oris03.L', 'oris03.R')], 0)
    T = mh.targets(); ei = np.concatenate([T['targets/ears/%s-ear-shape-pointed.index' % sd] for sd in ('l', 'r')]).astype(np.int64); ear_y = float(Qf[ei][:, 1].mean())
    W_ = mh.weights(); headpts = Qf[body][(W_[body, mh.NAMES.index('head')] + W_[body, mh.NAMES.index('neck')]) > 0.3]
    H = HG.Hair(np.concatenate([proxy, headpts]), P['hair'], G, {'eye': eye, 'mouth': mouth})
    im = HG.atlas(); mc, mcap = HG.mats(im); groups = [g_.name for g_ in P['skin'].vertex_groups]; extra = []
    st = R['style'][s]; kinds = [k for k, _ in st]
    eidx = np.unique(np.concatenate([T['targets/ears/%s-ear-%s.index' % (sd, k)] for sd in ('l', 'r') for k in ('shape-pointed', 'scale-incr', 'wing-incr')])).astype(np.int64)
    cap = HG.skin_cap((Qf, mh.FACES, W_[:, mh.NAMES.index('head')], eidx), groups, H.F, None, crest=0.04 if 'undercut' in kinds else None, lift=0.013 if 'curly' in kinds else 0.009)
    bpy.data.objects.remove(P['hair'], do_unlink=True); cap.name = 'r_hair'; cap.data.name = 'r_hair'; P['hair'] = cap; cap.parent = arm; mm = cap.modifiers.new('arm', 'ARMATURE'); mm.object = arm; extra.append(cap)
    if 'curly' in kinds: cap.shape_key_add(name='Basis'); HG.cap_puff(cap, 0.01)
    HG.cap_uv(cap, 'curly' if 'curly' in kinds else 'straight'); cap.data.materials.clear(); cap.data.materials.append(mcap)
    capW = K.world_verts(cap)
    for k, L in st:
        if k == 'long': H.long(capW, L, n=110 if s == 'f' else 90, width=0.05, ear_y=ear_y - 0.005, front=R.get('front', 0.0))
        elif k == 'mane': H.long(capW, L, n=70, width=0.045, ear_y=None)
        elif k == 'braids': H.side_braids(capW, L, xs=(-0.055, 0.055), width=0.02); H.side_braids(capW, L * 0.8, xs=(-0.035, 0.035), y=eye[1] - 0.1, width=0.018)
        elif k == 'braids2': H.side_braids(capW, L, xs=(-0.06, 0.06), y=ear_y - 0.03, width=0.03)
        elif k == 'backbraid': H.back_braid(capW, L)
        elif k == 'beard': H.beard(L, n=80 if L > 0.2 else 55, width=0.035, braids=2 if L > 0.2 else 0)
        elif k == 'curly': H.short(capW, L, n=90, width=0.04)
        elif k == 'curlylong': H.long(capW, L, n=80, width=0.05, kind='curly', ear_y=None)
        elif k == 'knot':
            top = capW[np.argmax(capW[:, 2] - 0.3 * capW[:, 1])]
            b = HG.bun(top + np.array([0, -0.01, 0.0], np.float32), [(0.025, 0.034), (0.055, 0.028)] if s == 'm' else [(0.03, 0.042)], groups, mcap)
            b.parent = arm; mm = b.modifiers.new('arm', 'ARMATURE'); mm.object = arm; extra.append(b)
    old = P['hairc']; bpy.data.objects.remove(old, do_unlink=True)
    o = H.build('r_hairc', groups, mc)
    if o: o.parent = arm; mm = o.modifiers.new('arm', 'ARMATURE'); mm.object = arm; extra.append(o); P['hairc'] = o; print('[part] hair cards', len(o.data.polygons))
    return extra
if __name__ == '__main__':
    for a in sys.argv[1:]:
        rid, s = a.rsplit('_', 1); build(rid, s)
