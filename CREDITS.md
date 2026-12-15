# Misty Realms: Living Worlds — 3D Asset Provenance & License Separation (`Jam` vs `Steam`)

> **License Separation Policy:**
> - **`own_private` (49 Models — 36 Modular Building Shell GLBs + 13 Tavern Furniture/Prop GLBs):** Generated privately by `alimmmdov020` in Meshy AI (`Lisans: Özel`, 4K/8K PBR). 100% owned commercial IP for both **OpenGame Jam #1 / Meshy Z-Axis Awards** and **Steam Commercial Release**.
> - **`blender_custom` (1 Model + Rigging Pipelines):** Built & rigged natively in Blender 5.0 (`boss_cave_spider_rigged.glb`, `scripts/auto_rig_spider_glb.py`, `scripts/process_and_rig_community_assets.py`). 100% in-house commercial IP.
> - **`external_cc0` / `external_meshy_ccby` (10 Models below):** Downloaded at 0 coins from Meshy Community public **CC0** listings, optimized to game-ready 60 FPS polycounts & WebP PBR in Blender 5.0, and auto-rigged with custom Blender 5.0 skeletal animations (`Idle`, `Walk`, `Attack_Lunge` / `Attack_Slash`). Tagged cleanly under `external_cc0` in the engine so the studio's **Source Filter (`Own` vs `Blender` vs `External`)** separates Jam/Community showcase assets from private Steam assets in 1 click.

---

## Meshy Community CC0 Asset Attributions (`public/models/external/`)

| Local Engine File | Original Meshy Title | Creator | License | Post URL | Processing & Rigging |
|---|---|---|---|---|---|
| `boss_shadow_spider_rigged.glb` | Shadow Spider MidPoly 100K | `HackerYacker` | CC0 | https://www.meshy.ai/tr/posts/shadow-spider-midpoly-100k-01a06f95-9f6b-74fd-ac36-ea277fe15357 | Decimated 103.8K → 22K tris + **Blender 5.0 27-bone 8-leg rig (`Walk`, `Idle`, `Attack_Lunge`)** |
| `enemy_chained_skeleton_rigged.glb` | Chained Skeleton | `Pivke` | CC0 | https://www.meshy.ai/tr/posts/chained-skeleton-019ff227-3f46-725e-a61d-d58980a87cd4 | **Blender 5.0 15-bone humanoid rig (`Idle`, `Walk`, `Attack_Slash`)** |
| `enemy_goblin_guardian_rigged.glb` | Dungeon Goblin Guardian | `pgoldschmit` | CC0 | https://www.meshy.ai/tr/posts/Dungeon-Goblin-Guardian-01a05c90-5437-7167-943e-783507cd7fe9 | Decimated 2.93M → 18K tris + **Blender 5.0 15-bone humanoid rig (`Idle`, `Walk`, `Attack_Slash`)** |
| `boss_orc_warlord_rigged.glb` | Skullbound Orc Warlord | `Noah Faye` | CC0 | https://www.meshy.ai/tr/posts/skullbound-orc-warlord-01a234d7-9a70-712c-ae6e-acd6c0243056 | Decimated 3.38M → 20K tris + **Blender 5.0 15-bone humanoid rig (`Idle`, `Walk`, `Attack_Slash`)** |
| `prop_weapon_rack_rustic.glb` | Rustic Wooden Medieval Weapon Rack | `Caleb Sterling` | CC0 | https://www.meshy.ai/tr/posts/rustic-wooden-medieval-weapon-rack-01a1f104-19fd-7345-86fe-42e3339a741c | Decimated 1.68M → 26K tris + 2K WebP PBR |
| `prop_knight_armor_stand.glb` | Knight Armor | `xxflasterxx` | CC0 | https://www.meshy.ai/tr/posts/knight-armor-01a2464f-254a-72b4-b3a8-dc3e8d333dfe | Decimated 1.73M → 26K tris + 2K WebP PBR |
| `prop_treasure_chest_gold.glb` | Treasure Chest | `DDaisy` | CC0 | https://www.meshy.ai/tr/posts/019ec6d1-6270-7510-9df7-1bea347ea99c | 17.2K tris + 2K WebP PBR |
| `prop_herbal_market_stand.glb` | Herbal Market Stand | `DDaisy` | CC0 | https://www.meshy.ai/tr/posts/019ec03e-f246-7a62-9555-8b1780dd8730 | 17.9K tris + 2K WebP PBR |
| `prop_spellbook_leather_tome.glb` | The Weathered Leather Tome | `therealkove` | CC0 | https://www.meshy.ai/tr/posts/019f949e-f32c-750c-8001-943c8dd4e953 | Decimated 521K → 14K tris + 2K WebP PBR |
| `prop_wooden_supply_cart.glb` | Wooden Horse Drawn Cart | `HackerYacker` | CC0 | https://www.meshy.ai/tr/posts/wooden-horse-drawn-cart-01a08378-ffeb-777f-8d37-e0f4e3a58967 | Decimated 100.3K → 25K tris + 2K WebP PBR |
