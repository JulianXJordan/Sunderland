# Third-party assets in the game's art

Only CC0 (public-domain dedication) assets are used for the realistic characters. Every source was checked
for its licence statement before use; nothing from the web other than the files below went into the build.

## Realistic characters: `game_assets/chars/human_m.glb`, `game_assets/chars/minotaur.glb`

| Used for | File | Source | Licence (where it is stated) |
|---|---|---|---|
| Body mesh (topology, UVs, eye helper spheres) | `makehuman/data/3dobjs/base.obj` | github.com/makehumancommunity/makehuman, commit a8bc2d54ff0a (2024-06-26) | CC0 1.0. The file header says "This asset was explicitly released as CC0 in september 2020". The repo's LICENSE.md section C covers "the base mesh and proxies" and "targets and modifiers"; the full text is in LICENSE.ASSETS.md. |
| Body shape (morph targets: male/young/caucasian, muscle/weight, torso/neck/shoulder targets) | `makehuman/data/targets.npz` | PyPI wheel `makehuman==1.3.2` (the compiled targets of the same repo) | CC0 1.0. Licence entry inside the archive (`targets/targets.license`): "author MakeHuman Team, license CC0, copyright (c) www.makehumancommunity.org 2001-2020"; also LICENSE.md section C. |
| Skeleton joint positions (collapsed from 163 bones to the game's 19-bone rig) | `makehuman/data/rigs/default.mhskel` | same repo and commit | CC0 1.0 (`"license": "CC0"`, "(c) 2020 Data Collection AB, Joel Palmius, Jonas Hauquier"). |
| Skin weights (merged onto the 19 bones) | `makehuman/data/rigs/default_weights.mhw` | same repo and commit | CC0 1.0 (`"license": "CC0"`, "(c) 2021 Data Collection AB, Joel Palmius, Jonas Hauquier"). |

Not used: MakeHuman's program code (AGPL-3.0). The files above were read by our own scripts
(`art/chars/mhbase.py`); no MakeHuman code was copied or run. MakeHuman's skins, hair, eyebrows, clothes and the
`game_engine` rig were not used. They are hosted on files.makehumancommunity.org, which is not reachable from here.

Made here, original to this project:
- All textures: painted procedurally in 3D (numpy noise) and baked in Blender into 1k colour and normal atlases.
- The bull head, horns, hooves, fur ruff and fetlocks: signed-distance sculpts in `art/chars/build_minotaur.py`.
- All clothing and armour: shells offset from the body, plus generated coat skirt, belt, pouches, harness and kilt.
- The rig mapping, the re-pose to the game's rest pose, and the runtime retargeting in `p103_realchars.js`.

The concept art in `art/concept/` is reference only (proportions, materials, palette); none of it is in the build.

## Tools (not distributed)
- Blender 5.3 (`bpy`, GPL): its output is not covered by the GPL.
- gltfpack / meshoptimizer: MIT.

## Runtime code reused
- `p103_realchars.js` uses the GLTFLoader, SkeletonUtils and meshopt decoder already vendored in `p93_artdata.js`
  (MIT; the licence headers are kept there). It adds no new third-party code.
