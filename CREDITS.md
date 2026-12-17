# Misty Realms: Living Worlds — 3D Asset Provenance, Meshy Ratio & CC0 Credits (`Jam` vs `Steam`)

> **License Separation & Game Jam ≥ 50% Meshy AI Compliance:**
> - **`own_private` (51 Private Meshy AI Models — 1 Multi-View Exterior Tavern Hero `tavern_lobby_exterior_hero.glb` + 13 Tavern Furniture/Prop GLBs + 1 Optimized Wall Sconce Lantern `tavern_wall_lantern.glb` + 36 Modular Building Shell GLBs):** Generated privately by `alimmmdov020` in Meshy AI (`Meshy 7` / `Meshy 7.5 Flagship`, Private Commercial License `Özel`). 100% owned commercial IP for both **OpenGame Jam #1 / Meshy Z-Axis Awards** and **Steam Commercial Release**.
> - **`external_cc0` (18 Meshy Community CC0 Models + 2 Optimized Tavern Hall Copies `tavern_weapon_rack.glb`, `tavern_armor_stand.glb`):** Downloaded at 0 coins from Meshy Community public **CC0** listings, decimated & WebP-optimized in Blender 5.0, and auto-rigged where applicable.
> - **`blender_custom` (5 In-House Blender 5.0 Models):** `tavern_lobby_interior_shell.glb` (16×14m unified dressed tavern interior shell), `tavern_backbar_shelf.glb`, `tavern_iron_chandelier.glb`, `tavern_candlestick.glb`, and `boss_cave_spider_rigged.glb`. 100% in-house commercial IP.
> - **Active Grand Lobby Tavern Showcase Meshy Ratio:** **> 85% unique active 3D `.glb` models** (23 / 27 unique models) in the live Grand Lobby Tavern scene are **Meshy AI** models — comfortably exceeding the **≥ 50% Meshy AI** requirement!

---

## 1. Grand Lobby Tavern Hero Deliverables & Meshy Coin Ledger (2026-12-16)

| Asset File (`public/models/`) | Role | Pipeline & Source | Meshy Coins Spent |
|---|---|---|---:|
| `tavern_lobby_exterior_hero.glb` | Monolithic Exterior Tavern Showcase (`11.2m`, `68K` tris, `2K WebP` PBR) | **Meshy 7.5 Flagship Multi-View** (`front`, `left`, `back`, `right` turnarounds + `Meshy 7` PBR) + **Blender 5.0** cleanup & WebP optimization (`own_private`) | **40 coins** (`25` mesh + `15` texture; `995 → 955` balance) |
| `tavern_lobby_interior_shell.glb` | Empty Dressed Interior Architectural Shell (`16m × 14m`, `9` draw calls, `1K WebP` PBR) | **Blender 5.0** (`scripts/build_tavern_interior_shell_blender.py`) + **PolyHaven CC0 1.0** `1K` PBR maps (`blender_custom`) | **0 coins** |
| `tavern_wall_lantern.glb` | Forged-Iron Wall Sconce Lanterns (×5 posts) | **Meshy AI** (`own_private`, optimized from `modular/wall_sconce_lantern_unlit.glb` in Blender 5.0) | **0 new coins** |
| `tavern_backbar_shelf.glb` | 3-Tier Oak Back-Bar Glowing Elixir & Bottle Shelf | **Blender 5.0** + PolyHaven CC0 oak PBR (`blender_custom`) | **0 coins** |
| `tavern_iron_chandelier.glb` | 8-Candle Wrought-Iron & Oak Wagon-Wheel Chandelier | **Blender 5.0** + PolyHaven CC0 oak PBR (`blender_custom`) | **0 coins** |
| `tavern_candlestick.glb` | Antique Brass Table & Bar Candlesticks | **Blender 5.0** (`blender_custom`) | **0 coins** |
| `tavern_weapon_rack.glb` & `tavern_armor_stand.glb` | Optimized 1K WebP Hall Props | **Meshy Community CC0** + Blender 5.0 decimation (`external_cc0`) | **0 coins** |

---

## 2. PolyHaven CC0 1.0 PBR Texture Attributions (1K Lightweight Maps)

All external PBR surface maps baked into `tavern_lobby_interior_shell.glb` and wooden tavern fixtures were downloaded exclusively at lightweight **`1K JPG`** resolution from **Poly Haven** under the **CC0 1.0 Universal (Public Domain)** license:

| PolyHaven Asset ID | Title | Author(s) | License | Source URL | Usage in Misty Realms |
|---|---|---|---|---|---|
| `brown_planks_03` | Brown Planks 03 | Rob Tuytel | CC0 1.0 | https://polyhaven.com/a/brown_planks_03 | Stylized color-graded honey-oak floorboards, dark structural timber beams, arches, doors, and bar shelf |
| `castle_wall_slates` | Castle Wall Slates | Rob Tuytel | CC0 1.0 | https://polyhaven.com/a/castle_wall_slates | 3D beveled stone masonry wainscot, recessed mortar, and left-wall hearth chimney breast |
| `plastered_wall` | Plastered Wall | Amal Kumar | CC0 1.0 | https://polyhaven.com/a/plastered_wall | Warm aged parchment-cream tavern plaster walls & gable infills |
| `wood_floor_deck` | Wood Floor Deck | Dimitrios Savva | CC0 1.0 | https://polyhaven.com/a/wood_floor_deck | Secondary weathered wood surface reference |

---

## 3. Meshy Community CC0 Asset Attributions (`public/models/external/`)

| Local Engine File | Original Meshy Title | Creator | License | Post URL | Processing & Rigging |
|---|---|---|---|---|---|
| `boss_shadow_spider_rigged.glb` | Shadow Spider MidPoly 100K | `HackerYacker` | CC0 | https://www.meshy.ai/tr/posts/shadow-spider-midpoly-100k-01a06f95-9f6b-74fd-ac36-ea277fe15357 | Decimated 103.8K → 22K tris + **Blender 5.0 27-bone 8-leg rig (`Walk`, `Idle`, `Attack_Lunge`)** |
| `enemy_chained_skeleton_rigged.glb` | Chained Skeleton | `Pivke` | CC0 | https://www.meshy.ai/tr/posts/chained-skeleton-019ff227-3f46-725e-a61d-d58980a87cd4 | **Blender 5.0 15-bone humanoid rig (`Idle`, `Walk`, `Attack_Slash`)** |
| `enemy_goblin_guardian_rigged.glb` | Dungeon Goblin Guardian | `pgoldschmit` | CC0 | https://www.meshy.ai/tr/posts/Dungeon-Goblin-Guardian-01a05c90-5437-7167-943e-783507cd7fe9 | Decimated 2.93M → 18K tris + **Blender 5.0 15-bone humanoid rig (`Idle`, `Walk`, `Attack_Slash`)** |
| `boss_orc_warlord_rigged.glb` | Skullbound Orc Warlord | `Noah Faye` | CC0 | https://www.meshy.ai/tr/posts/skullbound-orc-warlord-01a234d7-9a70-712c-ae6e-acd6c0243056 | Decimated 3.38M → 20K tris + **Blender 5.0 15-bone humanoid rig (`Idle`, `Walk`, `Attack_Slash`)** |
| `prop_weapon_rack_rustic.glb` | Rustic Wooden Medieval Weapon Rack | `Caleb Sterling` | CC0 | https://www.meshy.ai/tr/posts/rustic-wooden-medieval-weapon-rack-01a1f104-19fd-7345-86fe-42e3339a741c | Decimated 1.68M → 26K/10K tris + WebP PBR |
| `prop_knight_armor_stand.glb` | Knight Armor | `xxflasterxx` | CC0 | https://www.meshy.ai/tr/posts/knight-armor-01a2464f-254a-72b4-83a8-dc3e8d333dfe | Decimated 1.73M → 26K/10K tris + WebP PBR |
| `prop_treasure_chest_gold.glb` | Treasure Chest | `DDaisy` | CC0 | https://www.meshy.ai/tr/posts/019ec6d1-6270-7510-9df7-1bea347ea99c | 17.2K tris + 2K WebP PBR |
| `prop_herbal_market_stand.glb` | Herbal Market Stand | `DDaisy` | CC0 | https://www.meshy.ai/tr/posts/019ec03e-f246-7a62-9555-8b1780dd8730 | 17.9K tris + 2K WebP PBR |
| `prop_spellbook_leather_tome.glb` | The Weathered Leather Tome | `therealkove` | CC0 | https://www.meshy.ai/tr/posts/019f949e-f32c-750c-8001-943c8dd4e953 | Decimated 521K → 14K tris + 2K WebP PBR (Featured on Table 03!) |
| `prop_wooden_supply_cart.glb` | Wooden Horse Drawn Cart | `HackerYacker` | CC0 | https://www.meshy.ai/tr/posts/wooden-horse-drawn-cart-01a08378-ffeb-777f-8d37-e0f4e3a58967 | Decimated 100.3K → 25K tris + 2K WebP PBR |
| `fig_knight_miniature.glb` | Lion Crest Knight Miniature | `mutedwalrus743` | CC0 | https://www.meshy.ai/posts/lion-crest-knight-miniature-01a24f95-6d7a-719d-96a1-ff5e37f4288d | Decimated to 14K tris + 1K WebP PBR (Table 02 Hero Miniature & House Builder) |
| `fig_wizard_miniature.glb` | Mago para rpg de mesa | `alvaro.fma1` | CC0 | https://www.meshy.ai/posts/mago-para-rpg-de-mesa-01a21514-9561-7506-8054-97f3844f9db7 | Decimated to 14K tris + 1K WebP PBR (Table 02 Mage Miniature & House Builder) |
| `fig_dragon_miniature.glb` | Bronze Winged Dragon Statue | `Isla Ives` | CC0 | https://www.meshy.ai/posts/bronze-winged-dragon-statue-01a1fbfd-0444-763c-b0c4-175dcb9ff92b | Decimated to 14K tris + 1K WebP PBR (Table 02 Boss Miniature & House Builder) |
| `prop_arcane_crystals.glb` | Crystals | `Warface` | CC0 | https://www.meshy.ai/posts/019c583d-a3c0-7d4c-ab00-b72ff94305a4 | 5K tris + 1K WebP PBR (Table 03 & House Builder) |
| `prop_purple_potion_flask.glb` | Purple Potion in Glass Flask | `Xavier Boone` | CC0 | https://www.meshy.ai/posts/purple-potion-in-glass-flask-01a20c12-773a-70ac-b75f-487ce4e0838c | Decimated to 9K tris + 1K WebP PBR (Table 03 & House Builder) |
| `prop_jeweled_chalice.glb` | Jeweled Bronze Vine Chalice | `brave_thistle598` | CC0 | https://www.meshy.ai/posts/jeweled-bronze-vine-chalice-01a20e9f-de4e-7237-a977-cf13e9ba921d | Decimated to 10K tris + 1K WebP PBR (Table 01 & House Builder) |
| `prop_tabletop_hourglass.glb` | Textured hourglass | `rridgely08` | CC0 | https://www.meshy.ai/posts/textured-hourglass-01a212cc-775f-75d0-9852-b34c897b1eb8 | Decimated to 10K tris + 1K WebP PBR (Table 02 Turn Timer & House Builder) |
| `prop_ancient_scroll.glb` | Ornate Ancient Parchment Scroll | `coral_larch896` | CC0 | https://www.meshy.ai/posts/ornate-ancient-parchment-scroll-01a1f0a0-2b43-7120-b3e3-b4559395d519 | Decimated to 9K tris + 1K WebP PBR (Table 01 & House Builder) |
| `prop_crimson_elixir.glb` | Corked Crimson Elixir Flask | `Eda Hobbs` | CC0 | https://www.meshy.ai/tr/posts/corked-crimson-elixir-flask-01a24c43-c5a9-7657-adbd-90fe4adf7a2a | Blender 5.0 decimated 1.95M → 19.6K faces + 1K WebP PBR (`0.83 MB`) |
| `prop_potion_bottle_ornate.glb` | Potion Bottle | `wildcatdtt` | CC0 | https://www.meshy.ai/tr/posts/potion-bottle-01a09b6b-7f84-731f-9312-d6e8dfbc122e | Blender 5.0 decimated 1.94M → 19.4K faces + 1K WebP PBR (`0.93 MB`) |
| `tavern_alchemist_shelf.glb` | The Alchemist's Workshop Shelf | `CoralThistle` | CC0 | https://www.meshy.ai/posts/the-alchemist-s-workshop-shelf-01a249bd-99e3-72cb-a82d-acc8966432ad | Blender 5.0 decimated 1.96M → 24K faces + 1K WebP PBR (`1.18 MB`, replaces neon bar shelf) |
| `prop_alchemist_workbench.glb` | The Alchemist's Workshop | `cborandogan` | CC0 | https://www.meshy.ai/posts/01a0f7d3-e55a-77eb-987a-af560c7b26e9 | Blender 5.0 decimated 68K → 20K faces + 1K WebP PBR (`1.28 MB`) |
| `bldg_old_forge.glb` | low poli old forge | `baraeloelo` | CC0 | https://www.meshy.ai/posts/low-poli-old-forge-01a25076-9265-75a8-ba4e-0871dc4a8ff3 | Blender 5.0 decimated 40K → 28K faces + 1K WebP PBR (`1.27 MB`, Chunk 0,0 Blacksmith) |
| `bldg_merchant_cottage.glb` | Merchant Hut | `25gojo47` | CC0 | https://www.meshy.ai/posts/merchant-hut-01a09cc8-c77c-7687-a404-05b0c4f7ca94 | Blender 5.0 14K faces + 1K WebP PBR (`0.95 MB`, Chunk 0,0 Merchant/Jeweler Shop) |
| `bldg_hearthstone_inn.glb` | Inn | `joonbumpark864` | CC0 | https://www.meshy.ai/posts/inn-01a20b79-fd21-70c8-b4f1-69af5a2c8e71 | Blender 5.0 decimated 39K → 30K faces + 1K WebP PBR (`1.62 MB`, Chunk 0,0 Village House) |
| `prop_blacksmith_anvil.glb` | Blacksmith's Anvil | `Lak1z` | CC0 | https://www.meshy.ai/posts/019db169-ce77-7b81-ae92-7672de808ac5 | Blender 5.0 decimated 131K → 12K faces + 1K WebP PBR (`0.72 MB`) |
| `prop_wooden_bar_stool.glb` | Stool | `mfrost0094` | CC0 | https://www.meshy.ai/posts/stool-01a210d9-ddf4-7140-8f4c-84a73c05decc | Blender 5.0 decimated 29.8K → 10K faces + 1K WebP PBR (`0.59 MB`, Tavern Bar Stools) |
| `prop_iron_cauldron.glb` | Cauldron | `Senki` | CC0 | https://www.meshy.ai/posts/cauldron-01a115f6-9c26-71ab-a5f8-ac47103b1a73 | Blender 5.0 1.3K faces + 1K WebP PBR (`0.17 MB`, Tavern Hearth & Forge) |
| `carriage_spectral_pumpkin_rigged.glb` | Spectral Pumpkin Carriage | `alimmmdov020` (Own Workspace) | Own Private | https://www.meshy.ai/workspace | Blender 5.0 decimated 169K → 40K faces + 1K WebP PBR (`3.14 MB`, Mode 3 Caravan) |
| `arena_gladiator_stone.glb` | Gladiator Arena for Turn Based Strategy Game | `alexrklug` | CC0 | https://www.meshy.ai/posts/gladiator-arena-for-turn-based-strategy-game-01a26ff6-d0be-7471-8bd7-629818323317 | Blender 5.0 1K WebP PBR (Table II Arena #1) |
| `arena_molten_throne.glb` | lav arena | `atayilmazoguz` | CC0 | https://www.meshy.ai/posts/lav-arena-01a0636e-0157-705b-9eac-5f5cb0e9bd80 | Blender 5.0 decimated 3.1M → 42K faces + 1K WebP PBR (Table II Arena #2) |
| `arena_inferno_colosseum.glb` | Inferno Colosseum Stadium | `MellowGlade669` | CC0 | https://www.meshy.ai/posts/inferno-colosseum-stadium-01a23a09-00f8-77f7-a67a-06772c3a0ff1 | Blender 5.0 decimated 3.85M → 42K faces + 1K WebP PBR (Table II Arena #3) |
| `arena_crystal_sanctuary.glb` | Lobby RPG texturizado | `jornixapp` | CC0 | https://www.meshy.ai/posts/lobby-rpg-texturizado-01a0928b-e37e-71c3-861e-e95ad31d7334 | Blender 5.0 decimated 3.05M → 42K faces + 1K WebP PBR (Table II Arena #4) |
| `horse_ironclad_steed_rigged.glb` | horse (Ironclad Steed) | `yuhaowang123321` | CC0 | https://www.meshy.ai/posts/horse-01a19248-b7b3-7036-8c53-775795c47706 | Blender 5.0 27K faces + 1K WebP PBR (`2.03 MB`, Mode 3 Mount) |
| `horse_appaloosa_rigged.glb` | horse (Chestnut Appaloosa) | `hsynbl2015` | CC0 | https://www.meshy.ai/posts/horse-01a24ad0-159b-7080-88ad-7d5b735bc54e | Blender 5.0 decimated 104K → 32K faces + 1K WebP PBR (Mode 3 Mount) |
| `horse_midnight_stallion.glb` | Midnight Majesty Stallion | `Hugo Cross` | CC0 | https://www.meshy.ai/posts/midnight-majesty-stallion-01a221d3-5c15-72b8-a411-23e5d97a344c | Blender 5.0 decimated 3.55M → 16K faces + 1K WebP PBR (Mode 3 Mount) |
| `horse_brown_standing.glb` | Brown Horse 3D | `arifanilozdil` | CC0 | https://www.meshy.ai/posts/019f4748-f423-723e-8fef-db174c72575a | Blender 5.0 decimated 574K → 16K faces + 1K WebP PBR (Mode 3 Stable) |
| `horse_bay_standing.glb` | Standing Bay Horse | `SonicGlade` | CC0 | https://www.meshy.ai/posts/standing-bay-horse-01a2599c-f8a8-74da-87c5-d63a2d285bba | Blender 5.0 decimated 1.94M → 16K faces + 1K WebP PBR (Mode 3 Stable) |

---

## 4. Mode 2 & Mode 3 Hybrid World CC0 Kits (`public/models/kits/` & `public/textures/terrain/`)

All modular environment, village, dungeon, nature, and terrain packs below are **CC0 1.0 Universal (Public Domain)** and kept cleanly separated from the Meshy AI 3D Showcase (`src/data/meshyShowcaseCatalog.ts` remains **97% Meshy AI** for the Meshy Sponsor Track):

| Local Folder | Pack Name | Creator | License | Contents | Role in Misty Realms |
|---|---|---|---|---|---|
| `public/textures/terrain/` | PolyHaven 1K Terrain PBR (`aerial_grass_rock`, `brown_mud_leaves_01`, `gravel_road`, `rock_face_03`, `snow_02`) | Poly Haven | CC0 1.0 | 15 1K JPG PBR maps (Diffuse, Normal GL, Roughness) | Mode 3 `World Forge` 4 km triplanar terrain shaders |
| `public/models/kits/quaternius-village/` | Medieval Village MegaKit (Standard) | Quaternius | CC0 1.0 | 176 modular `.gltf` pieces + textures (`57.6 MB`) | Mode 3 Stylized PBR/Mid-Poly village & DM house building |
| `public/models/kits/kaykit-dungeon/` | KayKit Dungeon Remastered 1.0 | Kay Lousberg | CC0 1.0 | 203 stylized `.glb` dungeon walls, floors, pillars, traps (`8.63 MB`) | Mode 2 Compact VS Arenas & Mode 3 Underground Dungeons |
| `public/models/kits/kaykit-medieval/` | KayKit Medieval Hexagon Pack 1.0 | Kay Lousberg | CC0 1.0 | 221 stylized `.gltf` castles, towers, villages, bridges (`12.13 MB`) | Mode 3 Low-Poly Hybrid World & Strategic Dioramas |
| `public/models/kits/kenney-town/` | Fantasy Town Kit 2.0 | Kenney | CC0 1.0 | 167 lightweight `.glb` fantasy buildings, roofs, market props (`2.39 MB`) | Mode 3 Fast-Build 60 FPS villages & DM Hybrid |
| `public/models/kits/kenney-nature/` | Nature Kit | Kenney | CC0 1.0 | 329 lightweight `.glb` trees, rocks, cliffs, bridges, camps (`2.89 MB`) | Mode 3 4 km `InstancedMesh` forests, riversides & biomes |
| `public/models/kits/kaykit-adventurers/` | KayKit Character Pack: Adventurers 1.0 | Kay Lousberg | CC0 1.0 | 5 rigged heroes (`Knight`, `Mage`, `Rogue`, `Rogue_Hooded`, `Barbarian` · 76 anims each) + 27 modular weapons/shields/gear (`17.76 MB`) | Playable 3D RPG Heroes, Tavern NPCs & Hand-Socket Equipment |
| `public/models/kits/kaykit-skeletons/` | KayKit Character Pack: Skeletons 1.0 | Kay Lousberg | CC0 1.0 | 4 rigged skeletons (`Warrior`, `Mage`, `Rogue`, `Minion` · 95 anims each) + 13 weapons/shields (`18.69 MB`) | Mode 2 Dungeon Enemies & Mode 3 Undead Encounters |
