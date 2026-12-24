# muse-assets — Muse's approved Sunderlands race models

This branch carries the reworked base-race character models built by Muse
through the three-pass Asset Quality Pass. Julian reviews at pass 3.

## Delivery rule

Every file on this branch already has Julian's pass-3 approval. Delivery
is the approval. Claude integrates and merges assets as they arrive, with
no second sign-off. The `art-wip` branch is not touched by this delivery.

## Layout

One folder per game race ID at the branch root, one file per sex:

- `<raceid>/<raceid>_m.glb` and `<raceid>/<raceid>_f.glb`
- `manifest.json` at the root lists every asset with its race, sex,
  filename, byte size, triangle count, height in metres, approval date,
  material groups and any note Claude needs at integration.

## Model spec

- Single fused skinned mesh per file.
- Exactly the 19 contract bones, in order: hips, spine, chest, neck,
  head, clav.L, uarm.L, farm.L, hand.L, clav.R, uarm.R, farm.R, hand.R,
  thigh.L, shin.L, foot.L, thigh.R, shin.R, foot.R.
- At most 4 skin weights per vertex.
- Y up, metres, feet at origin, A-pose rest, part-anchor empties
  preserved.
- Textures are the approved 1024 pixel set (base, normal, roughness,
  WebP), shared across the material groups of each file.
- Named material groups inside each mesh, because the game tints those
  slots and armour hides the clothing slots: `skin`, `eyes`, `hair`
  (plus `hairc` if a model ever carries hair cards), `shirt`, `pants`,
  and `hide` where the race has one. Goliath's carved brow band uses its
  own `band` group. A single merged material would break customisation,
  so the split is part of the delivery, not a nicety.

## Integration stays on Claude's side

Part split, the shared texture pack and the file-size budget are
integration work. These are fused deliverables at the approved quality
standard. If a file fails validation against the manifest, the bones or
the material groups, report the failure exactly rather than working
around it silently.

## Batches

- Batch 1: orc, human, highelf, woodelf, darkelf, dwarf, halfling.
- Batch 2: tiefling, dragonborn, goliath, gnome, goblin.
- Batch 3 is in production (aasimar first) and will land here race by
  race as Julian approves each one.
