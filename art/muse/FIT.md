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
