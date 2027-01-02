# Muse delivery 1 — merge-gate fit record

Delivered on `muse-assets` (accd581), approved by Julian at pass 3; delivery is the approval. The delivered GLBs in this folder
are the untouched sources. The game ships fitted copies in `src/assets/chars/<race>_<sex>.glb.json`.

**Fit (Claude, merge technicals):** gltfpack simplification to ~40k triangles with border vertices locked (`-si R -slb -cc -kn -km`),
then textures re-encoded as WebP q80 at base colour 1024 px, normal 1024 px, metal-rough 512 px (`tools/muse/muse_fit.mjs`, batch in `tools/muse/muse_batch.sh`; `tools/muse/loadtest.js` loads every fitted body through the game's own vendored GLTFLoader).
Bones, skin weights, material groups and the h_* anchors are preserved. Gate: ≤ 1 MB per body (raised from the old 500 KB
gate, which would have needed ~15k triangles and visibly damaged the faces, hems and UVs).

**Loader:** pieces are read from the material groups (skin, eyes, hair, shirt, pants, hide, band); the bodies keep their authored
colours (no tinting) and every piece is always shown. Scale still comes from the game's own head height for the race.

**Validation exceptions (reported, not worked around):**
- goblin_m: the manifest first listed a `hair` group the file doesn't have. Resolved upstream (muse-assets 8531a92): the
  manifest now lists skin, eyes, shirt, pants, hide — he is bald by design. The file was correct as delivered.
- goliath_f: thin tan streaks on the face from the band texture paint, left as-is per Julian's approval (manifest note).

| asset | delivered tris | fitted tris | delivered | fitted |
|---|---|---|---|---|
| darkelf_f | 120438 | 39990 | 1479 KB | 741 KB |
| darkelf_m | 120510 | 39990 | 1426 KB | 718 KB |
| dragonborn_f | 120000 | 40004 | 1410 KB | 737 KB |
| dragonborn_m | 120002 | 39990 | 1446 KB | 760 KB |
| dwarf_f | 120004 | 40008 | 1436 KB | 730 KB |
| dwarf_m | 120000 | 40000 | 1414 KB | 726 KB |
| gnome_f | 120010 | 40140 | 1663 KB | 884 KB |
| gnome_m | 120002 | 41936 | 1674 KB | 914 KB |
| goblin_f | 120020 | 40150 | 1583 KB | 832 KB |
| goblin_m | 120000 | 40428 | 1304 KB | 634 KB |
| goliath_f | 122866 | 40012 | 1549 KB | 802 KB |
| goliath_m | 123636 | 40002 | 1578 KB | 641 KB |
| halfling_f | 120008 | 39994 | 1586 KB | 859 KB |
| halfling_m | 120008 | 39996 | 1598 KB | 851 KB |
| highelf_f | 113666 | 39994 | 1354 KB | 707 KB |
| highelf_m | 123828 | 40004 | 1522 KB | 789 KB |
| human_f | 112930 | 39996 | 1274 KB | 663 KB |
| human_m | 125848 | 40004 | 1350 KB | 671 KB |
| orc_f | 120004 | 40254 | 1369 KB | 700 KB |
| orc_m | 120000 | 39990 | 1357 KB | 661 KB |
| tiefling_f | 120019 | 40009 | 1506 KB | 773 KB |
| tiefling_m | 120001 | 39993 | 1455 KB | 764 KB |
| woodelf_f | 112584 | 40942 | 1567 KB | 876 KB |
| woodelf_m | 123278 | 40006 | 1598 KB | 827 KB |
| aasimar_f | 121309 | 40433 | 1615 KB | 884 KB |
| aasimar_m | 120014 | 41500 | 1553 KB | 861 KB |

Batch 3 opener (muse-assets 9122e00, Dec 24): aasimar pair. The fused halo lives in the hide group and is the only halo shown: attaching a real-char body hides the procedural rc_halo with the rest of the procedural body. The earlier aasimar_f sheen/eye-glow tweaks are skipped for Muse bodies (authored look). F hair shoulder-length and the absent cheek-filigree are as delivered (filigree waits for the creator markings layer).

| halfelf_f | 120036 | 41948 | 1608 KB | 914 KB |
| halfelf_m | 120010 | 40248 | 1523 KB | 832 KB |

Batch 3 race 2 (muse-assets 3a68456, Dec 24): half-elf pair; temple-tracery marking waits for the creator markings layer, as delivered.

| halforc_f | 120002 | 40018 | 1401 KB | 750 KB |
| halforc_m | 120000 | 40004 | 1420 KB | 762 KB |

Batch 3 race 3 (muse-assets 0569b52, Dec 25): half-orc pair; the left-cheek war-paint stripe waits for the creator markings layer, as delivered.

| duergar_f | 120004 | 40002 | 1390 KB | 722 KB |
| duergar_m | 120000 | 40040 | 1344 KB | 711 KB |

Batch 3 race 4 (muse-assets 7137403, Dec 25): duergar pair; the feminine left-upper-arm tattoo waits for the creator markings layer. Noted for Muse: the male's documented thin inner-forearm membrane at the extreme double-arm raise is the exact pose the skill-cinematic *gather* plays (both arms raised ~2.8 rad) and the combo wind-up reuses; it ships as delivered.

| firbolg_f | 120002 | 40694 | 1512 KB | 827 KB |
| firbolg_m | 120004 | 40002 | 1550 KB | 849 KB |

Batch 3 complete (muse-assets 9f06fff, Dec 25): firbolg pair; the brow-arc and nose-dot marking waits for the creator markings layer. Noted for Muse: the documented armpit folding-web at the extreme double-arm raise is again the skill-cinematic gather pose (and the combo wind-up) — ships as delivered.

Batch 4 + batch 5 opener (muse-assets bcd7972 … 4381b36, Dec 25–26): fey, dhampir, revenant, emberkin, undine, shardborn and beastkin pairs — 24 races / 48 bodies now in game. All 14 validate OK (bones, 5–6 material groups, anchors).

| fey_f | 120012 | 40034 | 1552 KB | 817 KB |
| fey_m | 120010 | 40056 | 1605 KB | 850 KB |
| dhampir_f | 120037 | 40641 | 1628 KB | 919 KB |
| dhampir_m | 120008 | 39994 | 1486 KB | 815 KB |
| revenant_f | 120046 | 40682 | 1606 KB | 838 KB |
| revenant_m | 120020 | 41944 | 1500 KB | 808 KB |
| emberkin_f | 120006 | 40882 | 1572 KB | 863 KB |
| emberkin_m | 120000 | 41612 | 1583 KB | 865 KB |
| undine_f | 120022 | 40078 | 1658 KB | 893 KB |
| undine_m | 120036 | 40210 | 1659 KB | 900 KB |
| shardborn_f | 120000 | 40010 | 1476 KB | 782 KB |
| shardborn_m | 120002 | 39994 | 1541 KB | 835 KB |
| beastkin_f | 120000 | 40026 | 1624 KB | 812 KB |
| beastkin_m | 120000 | 40242 | 1626 KB | 813 KB |

- Fey: built at scale 0.68 on Julian's ruling; p2_data Fey scale 0.84 → 0.68. Runtime: the body hovers (~0.17 m, slow bob) and the hide-group wings beat on a spine hinge in the vertex shader, in bind space before skinning (no wing bones in the contract). Gold filigree waits for the creator markings layer.
- Dhampir and Emberkin replace the older pre-Muse dhampir_m / emberkin_f bodies. The legacy self-lit "fire" look no longer applies to the approved Emberkin art (its crack glow is texture-only, as delivered); an emissive crack slot stays available if Julian wants it.
- Revenant male is the reference-likeness build (the skeleton variant stays with Muse, as noted). Shardborn scale 1.05 unchanged. Beastkin has no hair group (fused pelt), so the creator hair slot has nothing to swap.
- Aasimar halo dedupe confirmed for both sexes: attaching an approved body hides the procedural rc_halo with the rest of the procedural body, so only the fused halo shows.
- Markings owed to the creator markings layer: fey filigree, dhampir neck bite, revenant blue veins, undine temple scales, shardborn vein tracery and throat glow.

Batch 5 closer (muse-assets 6b68797 … 4dcfa67, Dec 26): felinari, kobold, minotaur and saurian pairs — the base-race programme is complete, 28 races / 56 bodies in game. All 8 validate OK.
| felinari_f | 120002 | 39988 | 1540 KB | 763 KB |
| felinari_m | 120002 | 40454 | 1578 KB | 784 KB |
| kobold_f | 120000 | 40030 | 1436 KB | 770 KB |
| kobold_m | 120000 | 40658 | 1451 KB | 774 KB |
| minotaur_f | 120000 | 40370 | 1617 KB | 896 KB |
| minotaur_m | 120000 | 44288 | 1593 KB | 915 KB |
| saurian_f | 120000 | 40102 | 1371 KB | 715 KB |
| saurian_m | 120000 | 40118 | 1429 KB | 744 KB |

- Felinari, Kobold and Saurian replace the older pre-Muse male bodies; the Minotaur pair replaces the single MakeHuman-era trial body (the race now routes through RC_RACE like the others). Minotaur male is tailless as approved.
- Kobold frill and Saurian crest/sail dedupe: those are procedural kit pieces (rc_frill, rc_sail) on the procedural body, which is hidden when an approved body attaches (only the weapon and shield stay), so only the fused hide frill/crest shows. Checked in a render of all eight bodies.

## Arena set — obstacles + climbable ruins (e9be86a, Julian pass 3 Dec 27) — merged in v109
- Validated: one material per file, LODs for every piece, `_tell` parts on climbable ruins, wall `_mid`/`_end`, masks R/G/B present (COLOR_0); no rigs. Triangle counts as the manifest. The obelisk centrepiece LOD (1,562 vs 1,500 working budget) is accepted as delivered.
- Collision circles: the manifest's (x, y) is Blender's ground plane; the game reads it as (x, z = -y) (checked against vertex footprints). Coverage of the footprint is loose on the centrepieces (ribcage about a third, colossus and obelisk about two thirds) and on pillars_aqueduct; these are playable as drafted, and a tighter set from Muse would improve them.
- Fit: textures re-encoded to WebP (1024), no geometry change: obstacles 3.3 MB → 0.88 MB, ruins 2.2 MB → 0.45 MB (src/assets/arena/*.glb.json).
- Game side (p164_arena.js): 2–4 obstacles per arena from those that suit the biome or dungeon, a centrepiece near the edge in about a third of large arenas; every climbing piece dressed with a ruin of its kind (walls repeat the 1.2 m module with end pieces, roofs and fronts face the arena centre); the colliders follow the models; handholds brighten within reach; R mask takes the local colour, G sways, B carries the calamity's colour. Centrepiece climbing and walk-through gaps are not wired yet (they stand as solid cover).
- Biome surface sets and the water set are merged here as files only; their game integration follows.

## Biome surface sets — 12 biomes (b12d2e8, f65335e, 985818d, 3bcc234, 9bee6d3, 2fe0791; pass 3 Dec 28) — integrated in v110
- Biomes: plains, desert, swamp, ash, tundra, autumn, badlands, blight, forest, jungle, bloom, glacier. Plains has no shore (by the concept). 141 maps validated: albedo and normal 1024 RGB, ormh 512 RGBA; edge-continuity ratio 1.1 median, 1.24 worst, so all seamless.
- Fit: PNG → WebP (albedo q80, normal q88, ormh q85 with alpha): 246 MB → 46 MB, about 3.9 MB a biome, under src/assets/biomes/<biome>/<surface>_<map>.webp, fetched per biome on demand.
- Game side (p165_surfaces.js): true-colour ground (ground and ground2 blended by noise and the ormh height; cliff projected from the sides on slopes; shore just above the water), normal and roughness from the maps, AO from ormh; the biome vertex colour stays as a tint so borders blend and a calamity's grading shows; snow above 34 m. Medium and High only; Low keeps the old ground. At most four sets are held; the rest are released as the hero moves on.
- To keep texture units in budget on phones, ground2 and shore use their albedo (ground2 also its ormh) but borrow the ground normal; cliff ormh is not sampled.
- Palette: sky top, sky horizon and fog applied (under calamity grading). Sun, ambient and the far-ground tints are recorded but not applied yet: the game's light is global rather than per biome.

## Shared water set (e9adab2, pass 3 Dec 28) — integrated in v111
- Four 1024 maps validated (two RGB normal layers, foam and caustics greyscale). Fit to WebP: 4.4 MB → 0.99 MB (src/assets/water/).
- Game side (p166_water.js): the two normal layers scroll against each other across the sea (swell at 26 m, ripple at 7 m); the open-sea colours (deep #162324, shallow #314e4f, foam #aabab9) replace the flat blue, shading between deep and shallow by view angle; foam gathers on the crests and thickens in storms and stormy seas; a calamity's water colour still takes over; caustics play on the ground just under the waterline (in the surface shader). Medium and High only; Low and the canon world keep the old sea.
- Not yet used: the per-concept water colour rows (Drowned Coast, Abyssal Trench, Kelpwood Shallows …) wait for a mapping of concept to biome or region; shore foam needs water depth, which the flat sea plane doesn't have.

## Crystal biome set (c9cd387) and the eight dungeon surface sets (b2f854f, 2a1490f, 66bf7cc, d3e2567; pass 3 Dec 28) — integrated in v111
- Crystal: 12 maps as the other biomes. Dungeons: floor, patches and wall for all eight, plus pools for the four that have one; 102 maps validated, fit to WebP 25.2 MB (assets/biomes/<key>/, dungeon slots stored as ground, ground2 and cliff).
- Game side: dungeon arena floors use floor and patches, with wall on the rim bank and slopes; the set loads when the first arena of that dungeon is built and the floor switches as soon as it arrives. Dungeon palettes (sky, fog) applied as with biomes.
- Pools are converted but not used yet: arena pools are still flat decals.

## Sky sets — batches 13–14: plains, desert, swamp, ash, tundra, autumn, badlands, blight + shared shaft and mist (9fe1db6, 9187960; pass 3 Dec 28) — integrated in v112
- Delivered layout differs from the spec, and is taken as delivered: five separate 256 × 1024 hour gradients (zenith at the top), greyscale 1024 cloud and storm-cloud sheets, a 2048 × 512 RGBA horizon band (content in the bottom quarter). Fit: the five gradients are packed into one 5 × 256 ramp per biome; clouds and band to WebP. 3.1 MB for all eight plus the shared images.
- Game side (p167_skies.js): the hour gradients replace the two palette sky colours (night, dawn, day and dusk blended by the clock, storm by the weather); the painted cloud sheets replace the noise clouds, the storm sheet fading in with the weather; the horizon band rings the sky (mapped as 90° tall from the horizon, its bottom row filling below it), lit by the hour and hazed toward the horizon colour; the calamity still grades the sky; fog follows the delivered horizon colour so land meets sky; skies cross-fade between biomes. Canon world, Low graphics and underground keep the old sky.
- Light: every biome's palette sun and ambient (all 13 biomes and the 8 dungeons that carry them) now tint the sunlight by day and the light bounced from the ground. Far-ground tints are still not applied.
- Not yet used: the shared light-shaft and mist images (converted; the shaft and mist effects are the next sky item). Biomes without a delivered sky (forest, jungle, bloom, glacier, crystal, high) keep the procedural sky with their palette colours.
- For Muse, not blocking: the band reads tall at 90°; the flat dark ground strip at its foot can sit above the game's own far ridges at some spots. If the band were authored with the ground strip thinner, or for a 45–60° height, it would seat better.

## Sky batches 15–16: forest, jungle, bloom, glacier, high, crystal (pass 3 Dec 28) — integrated in v113
- Same layout as batches 13–14, validated (gradients 256 × 1024, band 2048 × 512); packed and converted the same way. Every overworld biome now has a delivered sky.
- The highlands have a sky but no surface set yet, so their sky and fog palette (and sun and ambient on the light) come from the sky manifest; the other biomes keep the surface-set palette.

## Calamity texture packages, batches 17–45 (pass 3, Dec 29–30) — merged as files only in v113
- 29 packages, merged into art/muse so they're held in main. Their game wiring (overlay surfaces, calamity skies, arena re-skins, the Calamity programme in the Landscape spec) is the calamity-programme build, which starts against The Hollow Oath's package.

## Animation batch A1 — shared 19-bone clip library + Human M proof body (e58a5f7, Muse pass 3, Dec 30) — integrated in v114
- Validated: seven clips (idle 4.0 s, idle2 3.0 s, idle_v2 4.0 s, walk 1.0 s, run 0.73 s, hit 0.4 s, death 1.4 s), rotations on all 19 contract bones plus hips position; hips stay in place (x 0, z −0.007 throughout), only height moves; the proof body's skeleton matches the library exactly.
- Finding: the race bodies' rest poses differ from Human M by up to 22–48° on some bones (Minotaur forearm, Fey spine, Kobold hand), so raw clips would twist them. Handled game-side: each clip is baked once per body kind, carrying each bone's turn in world space from the library rest onto that body's rest; hips height is scaled to the body. Checked across all 32 bodies in the browser: every bone's world turn matches the library within 3° (resampling). No delivery change needed; the shared library stays the route.
- Game side (p168_anim.js): townsfolk and companions outside fights play idle (or idle_v2, kept per character), an occasional idle2, walk and run, blended by speed, 0.25 s blend in and out; fights, attacks, the dead, Low graphics and the canon world keep the procedural pose. About 0.7–1.6 ms a frame for the bodies in view on the test machine.
- Not yet used: hit and death (fights stay procedural until the attack and cast batches arrive).

## Walker's animation QA on v114 — three engine fixes, and batch A2 variants (2bbf568, Muse pass 3 Dec 31) — v115
- Companions marching in place: updateFollowers now reports a true zero at the post (it passed a distance-based speed while standing). The clip driver also measures speed from the body's actual movement each frame, so any caller's speed hint no longer matters. Checked in the browser: companions at their post hold idle at 100%.
- Fey hover on the clip path: the hover is now one function (feyLift) that both the procedural and the clip paths call. Checked: a clip-driven Fey's feet ride 0.22–0.64 m above the ground with the bob.
- Foot slip: each walk and run clip's own speed is measured from its frames (the feet's backward travel ÷ the time they spend travelling backward; 1.85 and 3.68 m/s on the pilot's walk and run, against Walker's 1.6 and 3.3), scaled by the posed body's measured hip height, and the play rate is set to the body's actual speed ÷ that. The walk/run switch sits at 1.3× the walk's own speed. Measured in the browser on Orc and Fey companions: the planted foot now keeps 26–55% of body speed when walking (the good walks) and 26–49% at catch-up running speeds, against Walker's ~75%. (The residual is largely the heel-to-toe roll of the ankle bone, which the metric counts.)
- A2: all 26 variants validated (in place; hips height only). Each character draws one idle, walk and run from the base and the variants by a hash of the character and world seed, kept for the run. Race signature clips (`idle_v2_duergar`, `idle_fey` …) replace the drawn clip for that race when present — supported, so idle_v2_duergar will be preferred automatically once published.
- For Muse: walk_v2 and walk_v4 slide in game (planted foot ~93–117% of body speed on Orc, 50–93% on Fey; every other walk 26–71%), so they're left out of assignment until revised. Runs are all fine.
- A3–A6 (attacks, skills and victory, climbing, hit/death/knockdown) merged as files; fighters on clips is the next build.

## Animation patch A7 (6f29a7e, Muse pass 3 Dec 31) — v118
- Pilot library: death foot-dip repair taken (hips still in place). Variants library: 27 clips incl. `idle_v2_duergar`, which the variant assignment now prefers automatically for Duergar who draw idle_v2.
- walk_v2 and walk_v4 still slide in game after the patch: planted foot at 138% / 144% of body speed on the Orc body and 119% / 122% on the Fey (A2 was ~95–117%); every other walk 26–71%, all runs 26–51%. Their backward foot travel per step is normal (0.5–0.8 m; own speeds 1.25 and 1.12 m/s), so the slip is not a speed mismatch — a slip above 100% means the planted foot moves faster than the body, which points to sideways or turning motion while the foot is down. Both stay out of assignment until revised.

## Jan 1 — v119 (Claude)
- A3–A6 live in game as assets/anim/{attacks,hitdeath,skills,climbing}.glb.json. Fighters swing on the A3 clips, with each clip's strike/release fraction placed on the game's hit moment; hit flinch, death/knockdown (death, death_v2, death_v3), climb_up + mantle on arena faces.
- Creator follow-up: skin tone now a ratio tint on reworked bodies (default tone = authored look, townsfolk unchanged); RC bodies no longer frustum-culled (Portrait keeps the torso).
- For Muse: on dragonborn_m the chest 'skin' piece also carries the sash/belt, so a non-default tone tints the sash too (visible at sk=1 red). The head/arms/tail skin sits in 'hide' (17,762 verts vs skin 3,923); the game tints 'hide' with the tone only where hide outweighs skin, so horn/hoof hide (minotaur) stays authored.

## Jan 1 — v120 (Claude): Walker's v119 finding
- Reproduced: a companion downed mid-swing before her grip for that weapon was taken ran the swing procedurally, so the clips were off when she fell, and the fall branch never ran (mixer frozen standing).
- Fixed: a fallen body is always driven on the clips (outside the swing gate); the swing state is cleared on the fall. Revivable falls play `knockdown`, real deaths a death variant; a revive plays `getup` from the prone pose, on the clips to the end. A grip taken by one body of a kind now serves every body of that kind.
- Probe (tools/playtest/down_probe.js), Walker's case: knockdown head 2.3 → 0.4–0.5 m within 0.5 s, held; get-up back to standing height in ~0.9 s.

## Jan 1 — v121 (Claude): A8 merged
- walk_v2 / walk_v4 back in assignment. In-game planted-foot slip (orc / fey): walk_v2 0.41 / 0.47, walk_v4 0.47 / 0.49, inside the other walks' 0.26–0.71. Heading repair confirmed.

## Jan 1 — v122 (Claude): calamity programme pilot, The Hollow Oath (textures and palette)
- Shipped: assets/calamities/hollow_oath/ (overlay albedo/normal/ormh, sky ramp as a 1×256 strip, horizon, moon, six arena atlases; 2.9 MB) plus assets/calamities/index.json (tools/calx_pack.py builds it; tools/calx_conv.py converts a package).
- Strength: the calamity's base (0.45 for the Hollow Oath) everywhere, rising to full within 60 m of the Herald's lair (from 420 m); dungeons take half.
- Ground: the overlay takes the terrain where its coverage alpha passes the local strength (soft edge), with its roughness, AO and normal. Dungeon floors share it.
- Sky: the calamity gradient and horizon band blend over the biome's by strength (about 42% at base, full at the lair), lit by the biome's hour; the coded grade steps aside as they come in. The painted moon replaces the coded moon; the painted horizon replaces the coded grave silhouettes.
- Palette: fog, sunlight, moon tint and water deep/shallow/foam follow the manifest by the same weight; the coded calamity water steps aside.
- Arena: the obstacles and ruins sets wear the painted re-skin while the calamity holds, and restore when it lifts.
- Not yet: the accents and the four hero variants (GLBs), shafts and mist, particles. No props_cal_hollow_oath.glb is in the package (the spec lists it as required); the coded calamity flora stays until one arrives.
- For Muse: in game the overlay's grave dust (median sRGB ~153,151,142) reads very pale against the biome grounds under the Hollow Oath's grey-blue light; at night near the lair it is close to snow. It's as authored; flagging in case a darker pass is wanted.

## Jan 2 — v123 (Claude): Hollow Oath models in game
- The four hero variants replace their base pieces (ob_colossus, ob_thornbriar, ob_ribcage, roof_belltower) in arenas fought past half strength (near the Herald's lair); colliders unchanged, as the manifest says. Measured over 96 arenas: 25 obstacle swaps and 28 belltower swaps at full strength, none at 0.3.
- Accents stand beside their hosts (your host notes → a table per obstacle), on the floor outside every collider: 461 placed across those arenas, none inside a collider, none past the wall.
- Textures are stripped from the delivered GLBs (the albedo and normal are byte-identical to the arena re-skin; the embedded ORMH is an earlier copy, so the game uses the arena re-skin's). 2.4 MB → 0.1–0.4 MB each.
- The thornbriar and colossus variants carry no `_tell` handhold mesh; the base ones don't either, so nothing is lost. The belltower variant's `_tell` is used.
