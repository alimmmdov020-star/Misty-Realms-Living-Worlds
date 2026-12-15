# Misty Realms — Master Modular Architecture Blueprints & Asset Catalog

> Saved canonical reference for **Shared Modular Library Assets** + **Per-Building Custom Hero Assets** across all major town buildings.
> Reference sheets are stored in `public/concept-3d/blueprints/` and visible in the in-app **3D Şəkillər** modal.

---

## 1. Shared Modular Library Assets (Ortaq Bina Kitabxanası)

Reference Sheet: `public/concept-3d/blueprints/blueprint_modular_library_kit.jpg`

These pieces are **reused across EVERY building** (Tavern, Blacksmith Forge, Runesmith, Adventurer's Emporium, Wizard Tower, Cottages, Guildhalls). External CC0 packs (Quaternius, KayKit, Kenney) or our Meshy `.glb` kit can fulfill any slot below while keeping the exact same `2.0m` grid standard.

### A. Wall & Base Modules (`Divar & Baza`)
| Asset ID | Name | Status / Source |
|---|---|---|
| `stone_foundation_slab_2x2` | Cobblestone Floor / Foundation Base Slab (`2m × 2m`) | Pending (or procedural textured box / CC0) |
| `stone_wainscot_base_2m` | Lower Stone Wall Wainscot Base (`2m × 1.1m`) | Concept image ready (`public/concept-3d/modular/stone_wainscot_base_2m.jpg`) |
| `wall_plaster_blank_2m` | Blank Plaster / Stone-Base Wall Panel (`2m`) | Procedural paintable wall mesh (`ModularBuildingRenderer.tsx`) |
| `wall_timber_framed_2m` | Timber-Framed Plaster Wall Panel | Composed from blank wall + `beam_straight_2m` + `pillar_timber_corner_04x4` |
| `frame_window_standalone` | Standalone Oak Window Frame (Hollow) | Concept image ready (`public/concept-3d/modular/frame_window_standalone.jpg`) |
| `window_leaded_glass` | Diamond Leaded-Glass Window Insert | Concept image ready (`public/concept-3d/modular/window_frame_14x16.jpg`) |
| `frame_door_rect` | Hollow Rectangular Oak Doorframe | Concept image ready (`public/concept-3d/modular/frame_door_rect.jpg`) |
| `frame_door_arched` | Hollow Arched Oak Doorframe | Concept image ready (`public/concept-3d/modular/frame_door_arched.jpg`) |
| `door_rect_wooden` | Heavy Oak Rectangular Door Leaf | Concept image ready (`public/concept-3d/modular/door_rect_wooden.jpg`) |

### B. Timber Framing (`Şalban & Karkas`)
| Asset ID | Name | Status / Source |
|---|---|---|
| `pillar_timber_corner_04x4` | Heavy Vertical Corner Oak Pillar | Concept image ready (`public/concept-3d/modular/pillar_timber_corner_04x4.jpg`) |
| `beam_straight_2m` | Straight Tileable Horizontal Oak Beam (`2m`) | Concept image ready (`public/concept-3d/modular/beam_straight_2m.jpg`) |
| `beam_diagonal_strut` | Diagonal Angled Timber Strut | Can reuse scaled/rotated `beam_straight_2m` |
| `corbel_brace_curved` | Curved Oak Knee-Brace Corbel (Small & Large) | Concept image ready (`public/concept-3d/modular/corbel_brace_curved.jpg`) |
| `iron_joiner_plate` | Forged Iron Beam Joiner Collar / Plate | Concept image ready (`public/concept-3d/modular/iron_joiner_plate.jpg`) |
| `roof_truss_aframe` | Triangular Timber Roof A-Frame Truss with Iron Brackets | **Next Priority** (Meshy or CC0/Blender) |
| `wall_sconce_lantern_unlit` | Forged Iron Wall Lantern Sconce (Unlit) | Concept image ready (`public/concept-3d/modular/wall_sconce_lantern_unlit.jpg`) |

### C. Roof Modules (`Dam Modulları`)
| Asset ID | Name | Status / Source |
|---|---|---|
| `roof_slope_shingle_2m` | Straight Sloped Wood-Shingle Roof Tile (`2m`) | **Next Priority** (Meshy or CC0/Blender) |
| `roof_ridge_peak_2m` | Double-Sloped Roof Peak / Ridge Cap (`2m`) | **Next Priority** (Meshy or CC0/Blender) |
| `roof_gable_end_2m` | Pitched Roof Gable Overhang End Cap | **Next Priority** (Meshy or CC0/Blender) |
| `roof_dormer_window` | Roof Dormer Window Module (Attic Window) | **Next Priority** (Meshy or CC0/Blender) |
| `roof_corner_valley` | L-Junction / Corner Roof Connector | **Next Priority** (Meshy or CC0/Blender) |

---

## 2. Building Blueprints & Custom Assets (`0-dan` / Unique Per Building)

Each full-scale 2-story building is assembled from the **Shared Modular Library** above, plus only **4 unique hero assets** that give the building its unmistakable identity:

### 1. Grand Tavern (`public/concept-3d/blueprints/blueprint_tavern_grand.jpg`)
- **Custom Asset 1:** `tavern_entrance_arch_sign` — Grand Timber Entrance Porch Arch & Hanging Tankard Sign
- **Custom Asset 2:** `stone_chimney_heavy` — Tall Heavy Cobblestone Chimney Stack *(also reusable on Blacksmith & Emporium!)*
- **Custom Asset 3:** `upper_balcony_hoist` — Wooden Upper Balcony Railing & Attic Rope Hoist
- **Custom Asset 4:** `door_arched_ironbound` — Heavy Iron-Studded Arched Oak Entrance Door *(concept ready: `door_arched_single_14x24.jpg`)*

### 2. Grand Blacksmith Forge (`public/concept-3d/blueprints/blueprint_blacksmith_forge_grand.jpg`)
- **Custom Asset 1:** `blacksmith_forge_furnace` — Stone Forge Smelter Furnace with Bellows & Chimney
- **Custom Asset 2:** `crane_hoist_smithy_sign` — Timber Wall Crane Hoist & Hanging Anvil Sign
- **Custom Asset 3:** `blacksmith_anvil_trough` — Forged Iron Anvil on Oak Stump (`prop_blacksmith_anvil.jpg` ready) + Wooden Water Quench Trough
- **Custom Asset 4:** `blacksmith_tool_rack_ingots` — Tongs/Hammer Tool Rack + Stacked Iron Ingots

### 3. Grand Runesmith Atelier (`public/concept-3d/blueprints/blueprint_runesmith_grand.jpg`)
- **Custom Asset 1:** `runesmith_forge_altar` — Glowing Cyan Rune-Carved Stone Forge & Altar with Bellows
- **Custom Asset 2:** `runestone_carving_pedestal` — Carved Stone Runic Anvil Pedestal with Hammer & Chisel
- **Custom Asset 3:** `rune_carving_bench` — Wooden Rune-Carving Workbench with Glowing Blue Crystal Cluster & Scrolls
- **Custom Asset 4:** `runesmith_sign_hoist` — Timber Pulley Hoist & Glowing Rune Hanging Sign

### 4. Adventurer's Emporium (`public/concept-3d/blueprints/blueprint_adventurers_emporium.jpg`)
- **Custom Asset 1:** `emporium_shop_porch_awning` — Timber Market Stall Porch with Red Fabric Awning & Sword/Potion Sign
- **Custom Asset 2:** `emporium_armor_weapon_racks` — Plate Armor Stand + Oak Sword & Halberd Weapon Racks
- **Custom Asset 3:** `emporium_magic_curio_displays` — Wooden Shop Counters with Glowing Potions, Crystals & Scrolls
- **Custom Asset 4:** `emporium_cargo_hoist_crate` — Attic Cargo Crane Hoist with Hanging Wooden Supply Crate
