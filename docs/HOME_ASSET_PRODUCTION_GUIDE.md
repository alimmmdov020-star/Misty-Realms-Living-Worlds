# Misty Realms: Home Asset & Modular Production Guide (GitHub → Google AI Studio Handoff)

> **READ THIS FIRST (FOR GOOGLE AI STUDIO):**
> This document is the single source of truth for preparing **2D concept images (for Meshy 3D)**, **Mode 1 cards/skills**, **Mode 2 miniatures**, and **Mode 3 open-world modular architecture** at home.
> Always read this alongside `docs/MISTY_REALMS_ARCHITECTURE_AND_LOGIC.md` and `docs/MISTY_REALMS_3D_BLUEPRINT.md`.
> **Do NOT re-generate assets listed in Sections 2 and 3 — they are ALREADY completed and in the repository!**

---

## 1. Visual Target & Modular "Lego" Architecture Strategy

Target interior reference: [`docs/references/tavern_interior_modular_target.jpg`](./references/tavern_interior_modular_target.jpg)

### Core Rule: NEVER Generate Whole Static Houses as One `.glb`
Whole-house `.glb` models break cutaway roofs, block enterable interiors, prevent custom floorplans, and destroy browser FPS on large maps.

Instead, every building in **Misty Realms** (the main Tavern, village cottages, guild halls, shops, castles, ruins) is built with a **2-Layer Infinite Modular System** (identical to Skyrim / Valheim / Enshrouded / House Flipper):

1. **Layer 1 — Seamless Stretched Surfaces (`0` new 3D models needed):**
   - Walls, floors, stone wainscoting bases, and inner roof plank ceilings use Three.js flat planes/boxes with `RepeatWrapping` seamless textures (`src/scene/modularTextures.ts`).
   - Stretching a wall from `2m` to `30m` adds zero geometry bloat and zero texture distortion.
   - **All 8 seamless `512×512` textures are ALREADY in `public/textures/modular/`** (362.8 KB total):
     - `wood_oak_warm_planks.jpg` (warm tavern oak floor)
     - `wood_ceiling_beams.jpg` (dark ceiling/roof inner planks)
     - `plaster_cream_warm.jpg` (cracked cream medieval wall plaster)
     - `stone_cobble_medieval.jpg` (wall lower stone wainscoting & courtyard cobbles)
     - `brick_warm_tavern.jpg` (warm medieval brick)
     - `roof_slate_blue_dark.jpg` (dark blue-slate roof shingles)
     - `wood_pine_cabin_logs.jpg` (nordic/village timber log walls)
     - `stone_ashlar_castle.jpg` (castle & dungeon cut granite blocks)

2. **Layer 2 — Infinite End-to-End 3D "Lego" Skeleton (`~10` modular `.glb` meshes):**
   - Every protruding architectural detail (beams, columns, curved corner braces, iron joiner plates, railings, stairs, door/window frames, roof slopes) snaps cleanly to our **`2.0m × 2.0m` grid** (`wall thickness = 0.30m`, `1F height = 4.0m`, `2F height = 3.6m`).
   - **Why big open-world maps stay 60 FPS:** Using Three.js `InstancedMesh`, loading ~10 modular `.glb` files (~4–5 MB total) lets us render **30+ unique enterable buildings, 500 pillars, 1,000 beams, and 300 railings in ~10 draw calls at 60 FPS**.
   - **Golden Tileability Tricks:**
     - **Flat 90° cut ends** on `beam_straight_2m`, `railing_balcony_2x1`, `wooden_fence_2m`, and `bridge_segment_2x2` so pieces extend endlessly (`2m + 2m + 2m...`).
     - **Seam-hider trick:** Placing `iron_joiner_plate` over any beam-to-beam or beam-to-pillar joint hides seams 100% and makes every connection look handcrafted!
     - **Roof A-Trusses & Wall X-Braces at `0` extra credits:** Built in code by combining angled `beam_straight_2m` + `iron_joiner_plate`!
     - **Mirrored Corbels:** Just ONE `corbel_brace_curved` mesh mirrored (`scale.x = -1`) gives the iconic curved medieval `Y`-arch braces on every column!

---

## 2. ALREADY COMPLETED 3D `.glb` MODELS (`public/models/`) — DO NOT RE-GENERATE

All **13 models below** are already generated, optimized, tested, and committed (`6.73 MB` total):

| # | File (`public/models/`) | Size | Notes / Usage |
|---|---|---|---|
| 1 | `tavern_table_round.glb` | 0.62 MB | Round oak tavern table (Mode 1 & interactive cover) |
| 2 | `tavern_table_long.glb` | 0.55 MB | Long banquet / Mode 2 diorama table |
| 3 | `tavern_bar_counter.glb` | 0.70 MB | L-shaped tavern bar counter |
| 4 | `tavern_chair.glb` | 0.42 MB | Carved oak & iron tavern chair (throwable) |
| 5 | `tavern_dm_throne.glb` | 0.57 MB | Carved oak dragon-crest DM throne |
| 6 | `tavern_fireplace.glb` | 0.62 MB | Stone hearth fireplace (live 3D fire added in engine) |
| 7 | `tavern_bed.glb` | 0.58 MB | 2F tavern bed (white linen for dynamic `mat_recolor`) |
| 8 | `wooden_barrel.glb` | 0.41 MB | Oak keg barrel on cradle |
| 9 | `ale_tankard.glb` | 0.24 MB | Oak & iron ale tankard |
| 10 | `wooden_crate.glb` | 0.35 MB | Solid intact wooden crate |
| 11 | `wooden_crate_broken.glb` | 0.37 MB | Damaged/broken loot crate variant (cheap/broken loot) |
| 12 | `wooden_chest.glb` | 0.85 MB | Solid watertight iron-strapped treasure chest |
| 13 | `wooden_chest_broken.glb` | 0.45 MB | Damaged/broken chest variant (cheap/broken loot) |

### ALREADY COMPLETED 2D WORLD ATLAS SYSTEM (ZERO 3D SCENE — 2D ONLY)
- **2D Parchment Map Image:** `public/maps/misty_realms_world_2d.jpg` (`1888×1248`, text-free hand-drawn medieval continent map)
- **Interactive 2D Atlas System:** `src/components/WorldAtlasView.tsx`, `src/data/worldAtlasData.ts`, `src/store/useWorldAtlasStore.ts`
  - 20 Misty Realms landmarks across 13 categories, live search, category chips, `20×20` grid (`A–T × 1–20`), SVG travel routes, click-to-pan minimap, right inspector drawer (ruler, population, danger bar, lore, DM Quest Hook), custom DM pin tool, and JSON export.
  - **Note:** 3D world terrain is intentionally NOT imported here — Mode 3 3D maps will be built natively with our modular `.glb` kit + instancing.

---

## 3. ALREADY READY 2D CONCEPT IMAGES (`public/concept-3d/`) — DO NOT RE-GENERATE

These **22 concept images** are already saved in the repo (`src/data/conceptImageVault.json`, status `"image-ready"`) and only need Meshy 3D conversion later:

### Modular Architecture (16 images ready)
- `public/concept-3d/modular/pillar_timber_corner_04x4.jpg` — Iron-banded vertical corner/wall timber pillar (`0.4×4m`)
- `public/concept-3d/modular/trim_timber_beam.jpg` — Timber wall/ceiling trim beam with built-in knee braces
- `public/concept-3d/modular/railing_balcony_2x1.jpg` — 2F oak balcony railing module (`2×1m`, snaps end-to-end)
- `public/concept-3d/modular/stair_flight_2x4x4.jpg` — Straight oak wall-side staircase flight (`2×4×4m`)
- `public/concept-3d/modular/frame_window_standalone.jpg` — Wall-free oak window frame & sill
- `public/concept-3d/modular/frame_door_arched.jpg` — Wall-free arched oak & iron doorframe
- `public/concept-3d/modular/door_arched_heavy.jpg` — Heavy arched oak & forged-iron door leaf
- `public/concept-3d/modular/roof_slope_2x3.jpg` — Slate & oak shingle sloped roof panel (`2×3m`, tileable)
- `public/concept-3d/modular/floor_trapdoor_hatch.jpg` — Hinged oak cellar trapdoor hatch
- `public/concept-3d/modular/bridge_segment_2x2.jpg` — Tileable oak & stone bridge segment (`2×2m`)
- `public/concept-3d/modular/castle_battlement_2x15.jpg` — Tileable castle stone battlement parapet (`2×1.5m`)
- `public/concept-3d/modular/portcullis_grate_26x32.jpg` — Sliding forged-iron castle/dungeon portcullis gate
- `public/concept-3d/modular/wall_door_double_frame_4x4.jpg` — Double doorway entrance wall frame (`4×4m`)
- `public/concept-3d/modular/wall_door_single_frame_2x4.jpg` — Single doorway wall frame (`2×4m`)
- `public/concept-3d/modular/wall_window_frame_2x4.jpg` — Window cutout wall frame (`2×4m`)
- `public/concept-3d/modular/wall_archway_2x4.jpg` — Stone & timber archway wall (`2×4m`)

*(Note: 16 modular images are in the vault; for our new House-Flipper/Lego workflow, prefer the **wall-free** standalone frames + beams/pillars over baked wall blocks so any wall texture can be swapped freely!)*

### Interior & Open-World Props (6 images ready)
- `public/concept-3d/tavern/bookshelf_filled.jpg` — Filled oak bookshelf with tomes & scrolls
- `public/concept-3d/props/brass_candlestick.jpg` — Ornate brass candlestick (unlit)
- `public/concept-3d/props/wall_banner_recolor.jpg` — Neutral off-white wall banner (`mat_recolor`)
- `public/concept-3d/props/wooden_signpost.jpg` — Blank hanging oak & iron tavern/road signpost
- `public/concept-3d/props/pine_tree_stylized.jpg` — Stylized evergreen pine tree (instanced forest)
- `public/concept-3d/props/mossy_boulder.jpg` — Mossy granite boulder cluster (instanced rocks/cover)

---

## 4. UNIVERSAL STYLE LOCK (USE ON EVERY 3D CONCEPT IMAGE)

Every image prepared at home for Meshy 3D **MUST** obey these rules so all models match our 13 existing `.glb` assets:

- **Art Style:** `World of Warcraft and Hearthstone stylized hand-painted PBR 3D game asset, chunky beveled medieval fantasy craftsmanship, warm hand-painted oak wood grain, dark hammered forged iron with rivets, crisp subtle ink linework`
- **Background:** `isolated on pure solid #FFFFFF white background, ZERO floor shadow, ZERO ground plane, ZERO text or watermark`
- **Lighting:** `soft even neutral studio lighting` (no dramatic orange firelight baked into textures!)
- **Fire / Glass / Flames:** NEVER generate fire flames, glowing magic particles, or smoke inside Meshy models — always generate **unlit** torches, lanterns, chandeliers, and campfires; live 3D fire & lights are added in Three.js!
- **Colorable Fabric (`mat_recolor`):** Any cloth that changes color by guild/faction/room (banners, blankets, canopies) must be **neutral warm off-white / cream linen**.
- **Tileable Parts:** Any piece meant to snap end-to-end (`beam`, `railing`, `fence`) MUST have **clean straight 90-degree flat cut ends** (no tapered tips or decorative end-caps).

---

## 5. EXACT MISSING IMAGES TO PREPARE AT HOME (READY-TO-PASTE PROMPTS)

### PRIORITY A — The 5 Missing Modular "Lego" Skeleton Pieces (Completes `tavern_interior_modular_target.jpg`)

#### A1. `public/concept-3d/modular/beam_straight_2m.jpg` — Infinite Tileable Timber Beam
> **Why:** The backbone of every building. Snaps end-to-end (`2m → 4m → 12m`) for wall bands, balcony edges, ceiling joists, roof A-trusses, and wall X-braces!
```text
3D game asset render of a single straight horizontal medieval fantasy heavy oak timber structural beam ONLY, perfectly uniform rectangular cross-section from end to end, clean flat straight 90-degree vertical cut ends with NO end caps and NO brackets so multiple beams can tile seamlessly end-to-end, chunky hand-painted warm oak wood grain with carved bevels and subtle chisel notches, World of Warcraft and Hearthstone stylized hand-painted PBR texture, crisp subtle ink linework, slight three-quarter front view showing full straight length and thickness, centered, isolated on pure solid white background, soft even studio lighting, no floor shadow, no wall, no text
```

#### A2. `public/concept-3d/modular/corbel_brace_curved.jpg` — Single Curved Oak Knee-Brace Corbel
> **Why:** Appears on every pillar-to-beam corner in the tavern target image. We generate **1** piece and mirror/rotate it in code across all buildings!
```text
3D game asset render of a single standalone medieval fantasy curved wooden architectural knee-brace corbel support ONLY (45-degree quarter-arch L-corner strut with one flat vertical back face and one flat horizontal top face so it mounts flush between a vertical timber pillar and an overhead beam), chunky hand-painted warm oak wood with carved chamfered edges and two small dark forged iron mounting nails, World of Warcraft and Hearthstone stylized hand-painted PBR texture, crisp subtle ink linework, three-quarter side view showing graceful concave curve and thickness, centered, isolated on pure solid white background, soft even studio lighting, no pillar, no wall, no floor shadow, no text
```

#### A3. `public/concept-3d/modular/iron_joiner_plate.jpg` — Forged Iron 4-Rivet Beam Joiner Strap (Seam Hider!)
> **Why:** Wraps over any joint where two beams meet end-to-end or meet a pillar/truss — hides seams 100% and adds authentic medieval craftsmanship!
```text
3D game asset render of a standalone medieval fantasy hammered dark forged iron structural beam joiner bracket plate ONLY, thick rectangular U-shaped metal collar strap with beveled dark steel edges and four chunky raised dome rivets on the front face, subtle weathered metallic sheen, World of Warcraft and Hearthstone stylized hand-painted PBR texture, crisp subtle ink linework, slight three-quarter front view showing wrap-around depth, centered, isolated on pure solid white background, soft even studio lighting, no wood beam inside, no floor shadow, no text
```

#### A4. `public/concept-3d/modular/frame_door_rect.jpg` — Standalone Rectangular Interior Doorframe (Wall-Free)
> **Why:** Matches all 5 rectangular room doorways (1F & 2F bedrooms, kitchen, WC, cottage doors) in `tavern_interior_modular_target.jpg`. Snaps onto ANY wall texture!
```text
3D game asset render of a standalone hollow rectangular medieval fantasy heavy oak wooden interior doorframe ONLY (NO door leaf, NO wall attached, completely empty open rectangular interior walkthrough), two thick vertical beveled oak posts topped with a slightly wider chunky horizontal oak lintel header beam, reinforced at the top corners with small dark hammered forged iron L-brackets and rivets, World of Warcraft and Hearthstone stylized hand-painted PBR texture, crisp subtle ink linework, slight three-quarter front view showing frame thickness, centered, isolated on pure solid white background, soft even studio lighting, no floor shadow, no text
```

#### A5. `public/concept-3d/modular/door_rect_wooden.jpg` — Standalone Rectangular Oak Door Leaf (Single or Double!)
> **Why:** Fits cleanly inside `frame_door_rect` (1 leaf for single rooms, 2 mirrored leaves for double tavern/hall doors; animates on `hinge-left`!).
```text
3D game asset render of a standalone vertical rectangular medieval fantasy heavy oak wooden door leaf ONLY (NO wall, NO doorframe posts, clean straight 90-degree outer edges so one works as a single door or two pair as double doors), chunky hand-painted warm oak vertical planks reinforced with two hammered dark forged iron horizontal strap hinges on the left edge, raised iron rivets, and a forged iron ring latch handle on the right side, World of Warcraft and Hearthstone stylized hand-painted PBR texture, crisp subtle ink linework, slight three-quarter front view showing solid wood thickness, centered, isolated on pure solid white background, soft even studio lighting, no floor shadow, no text
```

---

### PRIORITY B — High-Impact Tavern & Open-World Map Props (Not Yet in Vault)

#### B1. `public/concept-3d/tavern/chandelier_iron_wheel.jpg` — Hanging Tavern Wagon-Wheel Chandelier (Unlit)
```text
3D game asset render of a medieval fantasy hanging tavern chandelier made of a heavy carved warm oak wagon wheel rim bound with hammered dark forged iron bands, three short iron suspension chains meeting at a top ceiling ring, and eight unlit cream wax pillar candles resting on forged iron drip cups around the rim (NO flames, NO fire, unlit wicks only), World of Warcraft and Hearthstone stylized hand-painted PBR texture, crisp subtle ink linework, three-quarter front view, centered, isolated on pure solid white background, soft even studio lighting, no shadow, no text
```

#### B2. `public/concept-3d/tavern/bar_bottle_shelf.jpg` — Back-Bar Oak Bottle & Mug Wall Shelf
```text
3D game asset render of a standalone wall-mounted medieval fantasy tavern back-bar wooden shelf unit ONLY (NO wall behind it), chunky hand-painted warm oak three-tier open shelving with carved side brackets and small forged iron corner straps, stocked with stylized hand-painted amber green and ruby glass potion and ale bottles, cork stoppers, and two small wooden tankards, World of Warcraft and Hearthstone stylized hand-painted PBR texture, crisp subtle ink linework, three-quarter front view, centered, isolated on pure solid white background, soft even studio lighting, no floor shadow, no text
```

#### B3. `public/concept-3d/props/wooden_fence_2m.jpg` — Tileable 2m Village / Roadside Fence Segment
```text
3D game asset render of a standalone horizontal 2-meter medieval fantasy wooden village fence segment ONLY, two sturdy hand-hewn warm oak vertical posts on left and right ends connected by two rough-hewn horizontal timber rails and one diagonal brace held with dark forged iron nails, clean straight flat ends so multiple fence segments snap end-to-end along roads and yards, World of Warcraft and Hearthstone stylized hand-painted PBR texture, crisp subtle ink linework, slight three-quarter front view, centered, isolated on pure solid white background, soft even studio lighting, no grass, no ground, no floor shadow, no text
```

#### B4. `public/concept-3d/props/street_lantern_post.jpg` — Courtyard / Roadside Hanging Lantern Post (Unlit)
```text
3D game asset render of a standalone medieval fantasy tavern courtyard and village roadside wooden lantern post ONLY, sturdy carved warm oak vertical post anchored in a small chunky stone base with dark forged iron bands, curved iron top arm holding a hanging hexagonal forged iron glass lantern (clear pale neutral glass, UNLIT, NO flame, NO orange glow), World of Warcraft and Hearthstone stylized hand-painted PBR texture, crisp subtle ink linework, three-quarter front view, centered, isolated on pure solid white background, soft even studio lighting, no floor shadow, no text
```

#### B5. `public/concept-3d/props/stone_well_village.jpg` — Village Cobblestone Wishing Well
```text
3D game asset render of a standalone medieval fantasy village stone water well, circular stacked grey mossy cobblestone base wall, two sturdy warm oak timber side posts supporting a small pitched dark blue-slate shingle roof with wooden windlass crank, coiled rope, and hanging iron-banded oak bucket, World of Warcraft and Hearthstone stylized hand-painted PBR texture, crisp subtle ink linework, three-quarter isometric front view, centered, isolated on pure solid white background, soft even studio lighting, no grass, no floor shadow, no text
```

#### B6. `public/concept-3d/props/wooden_cart_wagon.jpg` — Medieval Wooden Supply Handcart / Merchant Wagon
```text
3D game asset render of a standalone medieval fantasy empty two-wheeled wooden merchant handcart wagon ONLY, chunky hand-painted warm oak plank bed with slatted low side rails, two sturdy iron-rimmed spoked oak wheels, front pulling shafts, and hammered dark forged iron corner straps, World of Warcraft and Hearthstone stylized hand-painted PBR texture, crisp subtle ink linework, three-quarter front view, centered, isolated on pure solid white background, soft even studio lighting, no cargo, no floor shadow, no text
```

#### B7. `public/concept-3d/props/campfire_ring_unlit.jpg` — Wilderness Stone-Ring Campfire (Unlit — 3D Fire Added in Engine)
```text
3D game asset render of a standalone medieval fantasy unlit wilderness campfire pit ONLY, neat circle of chunky hand-painted grey fieldstones surrounding a dark ash center with five stacked split oak firewood logs arranged in a teepee pyramid (NO fire, NO flames, NO smoke, NO glowing embers), World of Warcraft and Hearthstone stylized hand-painted PBR texture, crisp subtle ink linework, three-quarter top-down view, centered, isolated on pure solid white background, soft even studio lighting, no grass, no floor shadow, no text
```

---

### PRIORITY C — Mode 2 Tabletop Miniatures & Mode 3 Characters

#### C1. `public/concept-3d/props/miniature_pedestal_base.jpg` — Universal Mode 2 Miniature Pedestal Base
> **Smart Credit-Saving Strategy:** Instead of generating separate figurines for Mode 2 AND separate animated characters for Mode 3, we generate **ONE** ornate round tabletop pedestal base below. In Mode 2, every Mode 3 character simply stands posed on this pedestal like a carved tabletop miniature!
```text
3D game asset render of a standalone round tabletop RPG miniature display pedestal base ONLY (completely flat empty top surface with nothing standing on it), thick beveled warm carved oak circular disc wrapped around the outer rim with a hammered dark forged iron beveled ring and decorative rivets, World of Warcraft and Hearthstone stylized hand-painted PBR texture, crisp subtle ink linework, three-quarter elevated view, centered, isolated on pure solid white background, soft even studio lighting, no floor shadow, no text
```

#### C2. Character Concept Art Rules (For Mode 3 Rigged Characters & Mode 2 Miniatures)
When generating character reference images at home for Meshy (`A-Poz` + `Dörtgen` / Quad topology for smooth Mixamo/Meshy rigging):
1. **Pose:** Strictly **symmetrical front-facing neutral A-Pose** (arms relaxed ~35–45° away from body, legs slightly apart, facing straight forward — NEVER crossed arms, NEVER action pose!).
2. **Hands:** **EMPTY hands** (no sword, staff, or mug glued to the mesh — weapons & mugs are attached dynamically to hand bones in Three.js!).
3. **Clothing:** Chunky stylized silhouette; avoid long ultra-thin fluttering capes/ribbons that fuse to legs during auto-rigging.
4. **Suggested MVP Character Roster (100% Original Misty Realms Lore):**
   - `char_gnome_bartender.jpg` — Cheerful stout Gnome Tavern Keeper (leather apron, warm vest, rolled sleeves)
   - `char_imp_waiter.jpg` — Mischievous little Tavern Imp servant (small horns, vest, agile frame — carries chairs/mugs!)
   - `char_hero_knight.jpg` — Original Vagabond Knight / Warrior hero (steel-trimmed leather/plate, neutral cloak)
   - `char_hero_mage.jpg` — Original Mist Arcanist / Mage hero (layered tunic & coat, brass belt pouches)
   - `char_hero_rogue.jpg` — Original Shadow Scout / Night Thief (hooded dark leather armor, utility belt — doubles as Night Thief scenario enemy!)
   - `char_enemy_goblin.jpg` — Original Forest Raider / Mire Goblin (chunky fantasy silhouette for Night Road Ambush)

---

### PRIORITY D — Mode 1 Cards & Abilities (Home Prep Rules for Google AI Studio)

When designing new cards, skills, items, and artifacts in Google AI Studio at home, strictly preserve our engine's core data contract (`src/engine/types.ts`):

1. **STRICT Hand Separation (NEVER Mix!):**
   - `character.skillCards` → **Skills, Spells, Combat Maneuvers, and Passive Traits ONLY** (e.g., *Iron Parry*, *Mist Step*, *Tavern Brawler*, *Arcane Spark*).
   - `character.inventoryCards` → **Physical Gear, Weapons, Potions, Quest Papers/Letters, and Unique `SEALED_ARTIFACT` items ONLY** (e.g., *Rusty Dirk*, *Amber Ale Flask*, *Sealed Wax Decree*, *Whispering Compass*).
2. **Card Artwork Rules (if generating card art images at home):**
   - Aspect ratio: `3:4` portrait or `1:1` square illustration (painted dark-fantasy Hearthstone/MTG painterly style).
   - **NO embedded text, NO stat numbers, NO card border** inside the image — our React card UI overlays crisp bilingual (`EN`/`AZ`) titles, mana/AP cost, rarity border, and stats cleanly!
3. **Recommended Card Schema Fields for AI Studio Drafts:**
   - `id`, `kind` (`'skill' | 'weapon' | 'consumable' | 'paper' | 'SEALED_ARTIFACT'`), `rarity` (`'common' | 'rare' | 'epic' | 'sealed'`), `title: { en, az }`, `description: { en, az }`, `costAp` / `cooldown`, `tags`, `imagePath` (`./cards/<id>.jpg`).

---

## 6. Meshy Workspace Cheat-Sheet (For Next Session — Do NOT Waste Credits!)

- **NEVER use Meshy Agent Chat** — every single LLM reply burns **30 credits**!
- Always use **Meshy Web Workspace → `Model` → `Görüntüyü 3D'ye dönüştürmek`**:
  - **Model Türü:** `Akıllı Topoloji` (`20` credits with texture, includes **×4 FREE retries**!).
  - **Yapay Zeka Modeli:** `Meshy T3 Preview`
  - **Topoloji:**
    - Static buildings, modular parts, furniture, props, trees, rocks → **`Üçgen` (Triangle)**
    - Rigged/animated characters (heroes, NPCs, monsters) → **`Dörtgen` (Quad)**
  - **Doku:** `ON` → `Meshy 7` (`4K` for hero furniture/characters, `2K` for small props & modular beams).
  - **Poz. (CRITICAL!):**
    - Furniture, beams, frames, props, trees → **`OFF`** (leaving `Poz.` ON forces objects into broken T-poses!).
    - Rigged humanoid characters ONLY → **`A-Poz`**.
  - **Lisans:** `Özel` (Private).
- **Free Retry Tip (`0` credits):** If the 3D geometry itself has holes/gaps, click **`×4 Yeniden Oluştur`** on the **untextured mesh card** (regenerates geometry for free); clicking `×4` on the textured card only retries the texture.
- **Boxy Plank Seam Fallback:** If a boxy item (like a closed chest/crate) still has micro-gaps under `Akıllı Topoloji`, switch once to `Yüksek Detay` (`30` credits) for a 100% watertight mesh, then optimize down to `~8k–10k` tris (`< 0.9 MB`) locally with `gltf-transform` + `meshoptimizer`.
- **Target Budgets:** Every optimized `.glb` in `public/models/` should stay between **`0.25 MB – 0.90 MB`** (`3k – 10k` tris, `1024×1024` JPEG baseColor/ORM textures) for instant web load and locked 60 FPS.
