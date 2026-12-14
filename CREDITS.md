# Credits — third-party assets in the playground

Rule for this project: every third-party model, texture and HDRI is **CC0 or
CC-BY**. Anything else does not ship. Each entry names the asset, its author,
the licence and the source page, so a reviewer can re-check it without asking.

## Where the per-file ledger lives

`public/models/` carries the authoritative per-file record:

| File | What it holds |
|---|---|
| `public/models/ASSET_LICENSES.json` | one record per installed file: author, asset name, source page, download URL, licence, what we changed |
| `public/models/ASSET_HASHES.json` | sha256 + byte size per installed file |
| `public/models/ASSET_SOURCES.md` | human-readable table, generated from the JSON by `scripts/build_asset_sources.py` |

Re-check the ledger with
`node .qoder-scratch/asset-first/verify-licenses.mjs public/models/ASSET_LICENSES.json`.

## Third-party sources in use

All under CC0 1.0 Universal. 150 installed files, 62 distinct source pages,
98 distinct assets. One file (`ephemora-offroader.glb`) is our own Blender
build, not third-party data.

| Asset | Author | Licence | Source | Files |
|---|---|---|---|---|
| Asphalt033 | ambientCG | CC0 1.0 Universal | https://ambientcg.com/a/Asphalt033 | 1 |
| Asphalt033 Ambient Occlusion | ambientCG | CC0 1.0 Universal | https://ambientcg.com/a/Asphalt033 | 1 |
| Asphalt033 Displacement | ambientCG | CC0 1.0 Universal | https://ambientcg.com/a/Asphalt033 | 1 |
| Asphalt033 NormalGL | ambientCG | CC0 1.0 Universal | https://ambientcg.com/a/Asphalt033 | 1 |
| Asphalt033 Roughness | ambientCG | CC0 1.0 Universal | https://ambientcg.com/a/Asphalt033 | 1 |
| Concrete030 | ambientCG | CC0 1.0 Universal | https://ambientcg.com/a/Concrete030 | 1 |
| Concrete030 Ambient Occlusion | ambientCG | CC0 1.0 Universal | https://ambientcg.com/a/Concrete030 | 1 |
| Concrete030 Displacement | ambientCG | CC0 1.0 Universal | https://ambientcg.com/a/Concrete030 | 1 |
| Concrete030 NormalGL | ambientCG | CC0 1.0 Universal | https://ambientcg.com/a/Concrete030 | 1 |
| Concrete030 Roughness | ambientCG | CC0 1.0 Universal | https://ambientcg.com/a/Concrete030 | 1 |
| Grass004 | ambientCG | CC0 1.0 Universal | https://ambientcg.com/a/Grass004 | 1 |
| Grass004 Ambient Occlusion | ambientCG | CC0 1.0 Universal | https://ambientcg.com/a/Grass004 | 1 |
| Grass004 Displacement | ambientCG | CC0 1.0 Universal | https://ambientcg.com/a/Grass004 | 1 |
| Grass004 NormalGL | ambientCG | CC0 1.0 Universal | https://ambientcg.com/a/Grass004 | 1 |
| Grass004 Roughness | ambientCG | CC0 1.0 Universal | https://ambientcg.com/a/Grass004 | 1 |
| Gravel043 | ambientCG | CC0 1.0 Universal | https://ambientcg.com/a/Gravel043 | 1 |
| Gravel043 Ambient Occlusion | ambientCG | CC0 1.0 Universal | https://ambientcg.com/a/Gravel043 | 1 |
| Gravel043 Displacement | ambientCG | CC0 1.0 Universal | https://ambientcg.com/a/Gravel043 | 1 |
| Gravel043 NormalGL | ambientCG | CC0 1.0 Universal | https://ambientcg.com/a/Gravel043 | 1 |
| Gravel043 Roughness | ambientCG | CC0 1.0 Universal | https://ambientcg.com/a/Gravel043 | 1 |
| Ground024 | ambientCG | CC0 1.0 Universal | https://ambientcg.com/a/Ground024 | 1 |
| Ground024 NormalGL | ambientCG | CC0 1.0 Universal | https://ambientcg.com/a/Ground024 | 1 |
| Ground024 Roughness | ambientCG | CC0 1.0 Universal | https://ambientcg.com/a/Ground024 | 1 |
| Ground106 | ambientCG | CC0 1.0 Universal | https://ambientcg.com/a/Ground106 | 1 |
| Ground106 Ambient Occlusion | ambientCG | CC0 1.0 Universal | https://ambientcg.com/a/Ground106 | 1 |
| Ground106 Displacement | ambientCG | CC0 1.0 Universal | https://ambientcg.com/a/Ground106 | 1 |
| Ground106 NormalGL | ambientCG | CC0 1.0 Universal | https://ambientcg.com/a/Ground106 | 1 |
| Ground106 Roughness | ambientCG | CC0 1.0 Universal | https://ambientcg.com/a/Ground106 | 1 |
| Rock064 | ambientCG | CC0 1.0 Universal | https://ambientcg.com/a/Rock064 | 1 |
| Rock064 Ambient Occlusion | ambientCG | CC0 1.0 Universal | https://ambientcg.com/a/Rock064 | 1 |
| Rock064 Displacement | ambientCG | CC0 1.0 Universal | https://ambientcg.com/a/Rock064 | 1 |
| Rock064 NormalGL | ambientCG | CC0 1.0 Universal | https://ambientcg.com/a/Rock064 | 1 |
| Rock064 Roughness | ambientCG | CC0 1.0 Universal | https://ambientcg.com/a/Rock064 | 1 |
| Barrel 03 | Serhii Khromov | CC0 1.0 Universal | https://polyhaven.com/a/barrel_03 | 2 |
| Barrel_01 | Jorge Camacho | CC0 1.0 Universal | https://polyhaven.com/a/Barrel_01 | 2 |
| Bench Vice 01 | Yann Kervran, Antanas Kep | CC0 1.0 Universal | https://polyhaven.com/a/bench_vice_01 | 2 |
| Boulder 01 (boulder_01, LOD) | Rico Cilliers | CC0 1.0 Universal | https://polyhaven.com/a/boulder_01 | 2 |
| Caged Hanging Light | Ulan Cabanilla | CC0 1.0 Universal | https://polyhaven.com/a/caged_hanging_light | 2 |
| Celandine 01 (celandine_01, LOD) | Rob Tuytel, Rico Cilliers | CC0 1.0 Universal | https://polyhaven.com/a/celandine_01 | 2 |
| Concrete Road Barrier | Amal Kumar | CC0 1.0 Universal | https://polyhaven.com/a/concrete_road_barrier | 2 |
| Dandelion 01 (dandelion_01, LOD) | Rob Tuytel, Rico Cilliers | CC0 1.0 Universal | https://polyhaven.com/a/dandelion_01 | 2 |
| Dead Tree Trunk (dead_tree_trunk, LOD) | Rob Tuytel | CC0 1.0 Universal | https://polyhaven.com/a/dead_tree_trunk | 2 |
| Dry Branches Medium 01 (dry_branches_medium_01, LOD) | Rico Cilliers | CC0 1.0 Universal | https://polyhaven.com/a/dry_branches_medium_01 | 2 |
| Fern 02 | Rob Tuytel, Rico Cilliers | CC0 1.0 Universal | https://polyhaven.com/a/fern_02 | 1 |
| Fir Sapling Medium (fir_sapling_medium, LOD) | Rob Tuytel, Rico Cilliers | CC0 1.0 Universal | https://polyhaven.com/a/fir_sapling_medium | 2 |
| Fir Sapling Medium (fir_sapling_medium, LOD) (LOD2) | Rob Tuytel, Rico Cilliers | CC0 1.0 Universal | https://polyhaven.com/a/fir_sapling_medium | 1 |
| Fir Tree 01 (fir_tree_01, LOD) | Rob Tuytel, Rico Cilliers | CC0 1.0 Universal | https://polyhaven.com/a/fir_tree_01 | 2 |
| Fir Tree 01 (fir_tree_01, LOD) (LOD2) | Rob Tuytel, Rico Cilliers | CC0 1.0 Universal | https://polyhaven.com/a/fir_tree_01 | 1 |
| Fir Tree 01 twig ARM | Rob Tuytel, Rico Cilliers | CC0 1.0 Universal | https://polyhaven.com/a/fir_tree_01 | 1 |
| Fir Tree 01 twig OpenGL normal | Rob Tuytel, Rico Cilliers | CC0 1.0 Universal | https://polyhaven.com/a/fir_tree_01 | 1 |
| Fir Tree 01 twig alpha mask | Rob Tuytel, Rico Cilliers | CC0 1.0 Universal | https://polyhaven.com/a/fir_tree_01 | 1 |
| Fir Tree 01 twig diffuse | Rob Tuytel, Rico Cilliers | CC0 1.0 Universal | https://polyhaven.com/a/fir_tree_01 | 1 |
| Fire Hydrant | Gonçalo Felício | CC0 1.0 Universal | https://polyhaven.com/a/fire_hydrant | 2 |
| Flood Lights | James Ray Cock | CC0 1.0 Universal | https://polyhaven.com/a/flood_lights | 2 |
| Grass Medium 01 (grass_medium_01, LOD) | Rob Tuytel, Rico Cilliers | CC0 1.0 Universal | https://polyhaven.com/a/grass_medium_01 | 2 |
| Grass Medium 02 (grass_medium_02, LOD) | Rico Cilliers | CC0 1.0 Universal | https://polyhaven.com/a/grass_medium_02 | 2 |
| Hand Truck | Mutanzom3D | CC0 1.0 Universal | https://polyhaven.com/a/hand_truck | 2 |
| Handsaw Wood | Konrad Szałankiewicz | CC0 1.0 Universal | https://polyhaven.com/a/handsaw_wood | 2 |
| Industrial Wall Lamp | Kuutti Siitonen | CC0 1.0 Universal | https://polyhaven.com/a/industrial_wall_lamp | 2 |
| Kloppenheim 06 Pure Sky | Greg Zaal, Jarod Guest | CC0 1.0 Universal | https://polyhaven.com/a/kloppenheim_06_puresky | 1 |
| Metal Jerrycan Green | Ulan Cabanilla | CC0 1.0 Universal | https://polyhaven.com/a/metal_jerrycan_green | 2 |
| Metal Tool Chest | Yann Kervran, John Hutcheson | CC0 1.0 Universal | https://polyhaven.com/a/metal_tool_chest | 2 |
| Modular Chainlink Fence | James Ray Cock, Amal Kumar | CC0 1.0 Universal | https://polyhaven.com/a/modular_chainlink_fence | 2 |
| Modular Electricity Poles | James Ray Cock | CC0 1.0 Universal | https://polyhaven.com/a/modular_electricity_poles | 2 |
| Moss 01 | Rob Tuytel | CC0 1.0 Universal | https://polyhaven.com/a/moss_01 | 1 |
| Nettle Plant (nettle_plant, LOD) | Rob Tuytel, Rico Cilliers | CC0 1.0 Universal | https://polyhaven.com/a/nettle_plant | 2 |
| Old Drill Press | Harsh Vardhan Singh | CC0 1.0 Universal | https://polyhaven.com/a/old_drill_press | 2 |
| Old Military Compressor | Brian Speight | CC0 1.0 Universal | https://polyhaven.com/a/old_military_compressor | 2 |
| Old Tyre | MP | CC0 1.0 Universal | https://polyhaven.com/a/old_tyre | 2 |
| Pine Roots (pine_roots, LOD) | Rob Tuytel | CC0 1.0 Universal | https://polyhaven.com/a/pine_roots | 2 |
| Pine Sapling Small (pine_sapling_small, LOD) | Rob Tuytel, Rico Cilliers | CC0 1.0 Universal | https://polyhaven.com/a/pine_sapling_small | 2 |
| Pine Sapling Small (pine_sapling_small, LOD) (LOD2) | Rob Tuytel, Rico Cilliers | CC0 1.0 Universal | https://polyhaven.com/a/pine_sapling_small | 1 |
| Pine Tree 01 (pine_tree_01, LOD) | Rob Tuytel, Rico Cilliers | CC0 1.0 Universal | https://polyhaven.com/a/pine_tree_01 | 2 |
| Pine Tree 01 (pine_tree_01, LOD) (LOD2) | Rob Tuytel, Rico Cilliers | CC0 1.0 Universal | https://polyhaven.com/a/pine_tree_01 | 1 |
| Portable Generator | James Ray Cock | CC0 1.0 Universal | https://polyhaven.com/a/portable_generator | 2 |
| Propane Tank | Slinc | CC0 1.0 Universal | https://polyhaven.com/a/propane_tank | 2 |
| Propane Torch | Jan W | CC0 1.0 Universal | https://polyhaven.com/a/propane_torch | 2 |
| Rock 07 (rock_07, LOD) | Jenelle van Heerden | CC0 1.0 Universal | https://polyhaven.com/a/rock_07 | 2 |
| Rock 09 (rock_09, LOD) | Jenelle van Heerden | CC0 1.0 Universal | https://polyhaven.com/a/rock_09 | 2 |
| Rock Moss Set 01 (rock_moss_set_01, LOD) | Kless Gyzen | CC0 1.0 Universal | https://polyhaven.com/a/rock_moss_set_01 | 2 |
| Root Cluster 01 (root_cluster_01, LOD) | Jenelle van Heerden, Rico Cilliers | CC0 1.0 Universal | https://polyhaven.com/a/root_cluster_01 | 2 |
| Security Light | Maximilian Schuster | CC0 1.0 Universal | https://polyhaven.com/a/security_light | 2 |
| Shrub 01 (shrub_01, LOD) | Rico Cilliers | CC0 1.0 Universal | https://polyhaven.com/a/shrub_01 | 2 |
| Shrub 03 (shrub_03, LOD) | Rico Cilliers | CC0 1.0 Universal | https://polyhaven.com/a/shrub_03 | 2 |
| Single Root (single_root, LOD) | Jenelle van Heerden | CC0 1.0 Universal | https://polyhaven.com/a/single_root | 2 |
| Standing Chalkboard 01 | ParzivalCG | CC0 1.0 Universal | https://polyhaven.com/a/standing_chalkboard_01 | 2 |
| Stone 01 (stone_01, LOD) | Dario Barresi, Rico Cilliers | CC0 1.0 Universal | https://polyhaven.com/a/stone_01 | 2 |
| Street Lamp 01 | Josh Dean | CC0 1.0 Universal | https://polyhaven.com/a/street_lamp_01 | 2 |
| Tool Cart | Savva Zakharov | CC0 1.0 Universal | https://polyhaven.com/a/tool_cart | 2 |
| Tree Small 02 (tree_small_02, LOD) | Rico Cilliers | CC0 1.0 Universal | https://polyhaven.com/a/tree_small_02 | 2 |
| Tree Small 02 (tree_small_02, LOD) (LOD2) | Rico Cilliers | CC0 1.0 Universal | https://polyhaven.com/a/tree_small_02 | 1 |
| Tree Stump 01 (tree_stump_01, LOD) | Rob Tuytel | CC0 1.0 Universal | https://polyhaven.com/a/tree_stump_01 | 2 |
| Tree Stump 02 (tree_stump_02, LOD) | Rob Tuytel | CC0 1.0 Universal | https://polyhaven.com/a/tree_stump_02 | 2 |
| Water Manhole Cover | Raunox | CC0 1.0 Universal | https://polyhaven.com/a/water_manhole_cover | 2 |
| Wooden Crate 01 | James Ray Cock | CC0 1.0 Universal | https://polyhaven.com/a/wooden_crate_01 | 2 |
| Wooden Ladder 02 | JN_3DPRINTINGNERD | CC0 1.0 Universal | https://polyhaven.com/a/wooden_ladder_02 | 2 |
| Worn Metal Rack | Luca B | CC0 1.0 Universal | https://polyhaven.com/a/worn_metal_rack | 2 |
|  | EPHEMORA | CC0 1.0 Universal (own work, built in Blender by EPHEMORA) | scripts/blender/build_offroader.py (original EPHEMORA asset, no third party data, no brand logos) | 1 |

## Assets added by the visual overhaul

Assets fetched for the golden-hour / rally rebuild land in
`public/assets/playground/{models,textures,hdri}` and are registered here
before they are referenced by code. Nothing enters that directory without a
row below.

| Asset | Author | Licence | Source | Used for |
|---|---|---|---|---|
| _(none yet)_ | | | | |

## Open provenance gaps (verified, not yet resolved)

These are stated as found, not as fixed.

1. **14 files in `ASSET_HASHES.json` no longer match the file on disk.** The
   tree and shrub models were re-exported at higher fidelity and the ledger was
   not regenerated, so `ASSET_SOURCES.md` currently claims "150/150 verified"
   while 14 checks fail. Example: `trees/fir_tree_01_lod0.glb` is recorded at
   2 287 728 bytes and is 8 228 036 on disk. The licence data itself is intact
   (author, source page and CC0 are unchanged) — only the digest and size are
   stale. Fix: regenerate `ASSET_HASHES.json` and rebuild `ASSET_SOURCES.md`.
2. **`public/audio/jeep/v8-idle.m4a`, `v8-load.m4a`, `v8-wot.m4a`** (~96 KB
   total) ship with no recorded source, author or licence anywhere in the repo,
   and no code references them — the engine sound is synthesised in
   `src/components/playground/ui/PlaygroundSound.tsx` with the Web Audio API.
   Unreferenced and ungoverned; they need a licence record or removal.
