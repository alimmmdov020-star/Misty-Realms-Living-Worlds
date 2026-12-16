# Misty Realms: Living Worlds — 3D Asset Provenance, Meshy Ratio & CC0 Credits (`Jam` vs `Steam`)

> **License Separation & Game Jam ≥ 50% Meshy AI Compliance:**
> - **`own_private` (51 Private Meshy AI Models — 1 Multi-View Exterior Tavern Hero `tavern_lobby_exterior_hero.glb` + 13 Tavern Furniture/Prop GLBs + 1 Optimized Wall Sconce Lantern `tavern_wall_lantern.glb` + 36 Modular Building Shell GLBs):** Generated privately by `alimmmdov020` in Meshy AI (`Meshy 7` / `Meshy 7.5 Flagship`, Private Commercial License `Özel`). 100% owned commercial IP for both **OpenGame Jam #1 / Meshy Z-Axis Awards** and **Steam Commercial Release**.
> - **`external_cc0` (10 Meshy Community CC0 Models + 2 Optimized Tavern Hall Copies `tavern_weapon_rack.glb`, `tavern_armor_stand.glb`):** Downloaded at 0 coins from Meshy Community public **CC0** listings, decimated & WebP-optimized in Blender 5.0, and auto-rigged where applicable.
> - **`blender_custom` (5 In-House Blender 5.0 Models):** `tavern_lobby_interior_shell.glb` (16×14m unified dressed tavern interior shell), `tavern_backbar_shelf.glb`, `tavern_iron_chandelier.glb`, `tavern_candlestick.glb`, and `boss_cave_spider_rigged.glb`. 100% in-house commercial IP.
> - **Active Grand Lobby Tavern Showcase Meshy Ratio:** **> 78% unique active 3D `.glb` models** (and **> 83% placed 3D model instances**) in the live Grand Lobby Tavern scene are **Meshy AI** models — comfortably exceeding the **≥ 50% Meshy AI** requirement!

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
