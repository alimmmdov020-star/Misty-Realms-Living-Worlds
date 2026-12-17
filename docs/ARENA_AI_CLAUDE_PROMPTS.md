# Misty Realms — Arena AI (Claude) Master Prompts

Use these self-contained Master Prompts in Arena AI (Claude) across your two accounts to conserve Antigravity / Google AI Pro quota while keeping 100% alignment with our repo's exact paths, types, and rules.

*(Full interactive artifact is also pinned in your Antigravity sidebar at `ARENA_AI_CLAUDE_PROMPTS.md`.)*

---

## PROMPT #1 (Hesab 1) — Mode 2: Table II 3D Tactical VS Arena & Combat Engine

```markdown
You are a senior Three.js / React Three Fiber + TypeScript game engineer working on **Misty Realms: Living Worlds** (React 18 + TypeScript 5.7 strict + Vite 6 + `@react-three/fiber` v8 + `@react-three/drei` v9 + `three` 0.170 + `zustand` v5).

Build **Mode 2 — Table II 3D Tactical VS Arena & Turn-Based Combat Engine** as drop-in production TypeScript modules with ZERO errors under `tsc -b && vite build`.

### Immutable Project Rules (NEVER Violate)
1. **Strict Skill vs Inventory Separation:** Skill cards are ONLY pure skills/traits (`ACTIVE_ABILITY`, `PASSIVE_TRAIT`, `REACTION_SKILL`). Weapons/potions/artifacts are separate items (never put weapons inside skill cards).
2. **Relative Paths Only (OpenGame compliance):** Every `.glb` URL MUST start with `./models/` (never `/models/`).
3. **60 FPS WebGL Performance:** NEVER use `backdrop-filter: blur(...)` over WebGL `<Canvas>`. Keep dynamic lights <= 5.
4. **Bilingual UI (EN + AZ):** Read `language` (`'en' | 'az'`) from `useLandingStore`.
5. **No External Dependencies:** Use only already installed packages (`react`, `three`, `@react-three/fiber`, `@react-three/drei`, `lucide-react`, `zustand`).

### Exact Existing Contracts You MUST Import & Use (Already In Repo)
- `src/store/useLandingStore.ts`: `language`, `setLanguage`, `setActiveView` (`'table2-arena' | 'landing'`), `selectMode`
- `src/store/useTableSettingsStore.ts`: `TABLE_II_HEROES`, `TABLE_II_OPPONENTS`, `TABLE_II_ARENAS`, `useTableSettingsStore` (`table2`, `updateTable2`)
  - 4 Meshy 3D Arenas already wired in `TABLE_II_ARENAS`:
    - `tavern-brawl`: `./models/external/arena_gladiator_stone.glb` (`arenaSpanMeters: 18`)
    - `spider-cavern`: `./models/external/arena_molten_throne.glb` (`arenaSpanMeters: 20`)
    - `dungeon-ruins`: `./models/external/arena_inferno_colosseum.glb` (`arenaSpanMeters: 22`)
    - `forest-bridge`: `./models/external/arena_crystal_sanctuary.glb` (`arenaSpanMeters: 20`)
- `src/scene/AssetModelLoader.tsx`: `<AssetModelLoader url targetHeightMeters targetWidthMeters pivotMode position rotation playAnimation castShadow receiveShadow />`
  - Rigged Boss clips:
    - `boss_shadow_spider_rigged.glb`: `'Idle'`, `'Walk'`, `'Attack_Lunge'`
    - `enemy_chained_skeleton_rigged.glb`: `'Idle'`, `'Walk'`, `'Attack_Slash'`
    - `enemy_goblin_guardian_rigged.glb`: `'Idle'`, `'Walk'`, `'Attack_Slash'`
  - Victory Loot Chest: `./models/external/prop_treasure_chest_gold.glb`
  - Healing Potion Prop: `./models/external/prop_crimson_elixir.glb`
- `src/scene/glPerf.ts`: `detectSoftwareWebGL(): boolean`

### Exact Deliverables to Output (Complete Full Files — No Placeholders)
1. `src/engine/arenaCombatEngine.ts`: Pure deterministic combat state machine (difficulty scaling `story/balanced/deadly`, tactical grid movement, 3 pure class Skill Cards with cooldowns + `STUN/SHIELD/BURN`, separate Crimson Elixir inventory healing, D20 Nat 20 crit / Nat 1 fumble, Boss AI turn, Free DM Skirmish controls + Turn Rewind snapshots, bilingual EN/AZ combat log).
2. `src/engine/arenaCombatEngine.test.ts`: >= 6 unit tests using `node:test` and `node:assert/strict`.
3. `src/components/TableTwoArenaView.tsx`: Full 3D R3F scene loading `selectedArena.glbUrl`, clickable tactical grid (`showTacticalGrid`), animated Hero vs Boss with rigged attack clips + hit flash + floating `<Html>` HP/damage popups + Victory Gold Loot Chest + compact bilingual HUD.
4. CSS block prefixed `.t2a-*` for `src/styles.css` (zero `backdrop-filter: blur`).
```

---

## PROMPT #2 (Hesab 2) — Mode 3: Infinite Chunk Populator (Nature + Villages + Horses + Caravans + Hybrid Style) & DM Sandbox Placement + ZIP Export

```markdown
You are a senior Three.js / React Three Fiber + TypeScript procedural world engineer working on **Misty Realms: Living Worlds** (React 18 + TypeScript 5.7 strict + Vite 6 + `@react-three/fiber` v8 + `@react-three/drei` v9 + `three` 0.170 + `zustand` v5 + `jszip`).

Phases 1–3 of our Minecraft-style Infinite Chunk World Forge are ALREADY live:
- `src/world-forge/rng.ts`: `normalizeSeed`, `fnv1a`, `mulberry32`, `RngStream`, `streamFor`, `hash2`
- `src/world-forge/worldSampler.ts`: `InfiniteWorldSampler` (`seed`, `archetype`, `spec.seaLevel`, `spawnHeight`, `sampleHeight(wx, wz)`, `sample(wx, wz)`, `sampleNormal(wx, wz, eps)`)
- `src/world-forge/InfiniteChunkManager.ts`: `CHUNK_SIZE = 128`, `StreamedChunk` (`group: THREE.Group`), Chunk `(0, 0)` already holds our 33.84 MB Tavern + village square inside `dist < 44m` (NEVER spawn random trees/rocks inside `Math.hypot(wx, wz) < 44`).
- `src/data/cc0KitCatalog.ts`: `HybridWorldStylePreset = 'stylized-pbr' | 'stylized-lowpoly' | 'hybrid-blend'`

### 100% VERIFIED Disk Paths (Use ONLY These!)
- Kenney Nature `.glb`: `./models/kits/kenney-nature/{tree_pineDefaultA,tree_pineTallA,tree_oak,tree_detailed,rock_largeA,rock_tallA,stone_largeA,campfire_stones,tent_detailedOpen,log_stack,bridge_center_wood}.glb`
- Meshy Stylized PBR Buildings, Horses & Props `.glb`:
  - `./models/external/bldg_old_forge.glb`
  - `./models/external/bldg_merchant_cottage.glb`
  - `./models/external/bldg_hearthstone_inn.glb`
  - `./models/external/horse_ironclad_steed_rigged.glb`
  - `./models/external/horse_appaloosa_rigged.glb`
  - `./models/external/horse_midnight_stallion.glb`
  - `./models/external/horse_brown_standing.glb`
  - `./models/external/horse_bay_standing.glb`
  - `./models/external/carriage_spectral_pumpkin_rigged.glb`
  - `./models/external/prop_wooden_supply_cart.glb`
  - `./models/external/prop_blacksmith_anvil.glb`
  - `./models/external/prop_herbal_market_stand.glb`
  - `./models/external/prop_treasure_chest_gold.glb`
  - `./models/external/prop_arcane_crystals.glb`
- KayKit Medieval `.gltf`: `./models/kits/kaykit-medieval/buildings/blue/building_{home_A,home_B,tower_A,blacksmith,castle,tavern,market,mine}_blue.gltf`

### Exact Deliverables to Output
1. `src/world-forge/chunkPopulator.ts`: Pure deterministic `planChunkDecorations(sampler, cx, cz, stylePreset)` (excludes water, cliffs `normalY < 0.72`, roads `roadMask > 0.35`, and spawn `dist < 44m`) + `THREE.InstancedMesh` GPU batcher (`populateChunkGroup`) with clean `dispose()`, spawning biome forests/rocks + ~18% POI chunks (`HAMLET`, `WATCHTOWER`, `CAMP`, `HORSE_HERD`, `ARCANE_SHRINE`) adapting to `stylized-pbr` / `stylized-lowpoly` / `hybrid-blend`.
2. `src/world-forge/worldExporter.ts`: `jszip` exporter saving `world-blueprint.json` + `minimap.png` + bilingual `README.txt`.
3. `src/world-forge/chunkPopulator.test.ts`: `node:test` unit tests verifying determinism, exclusion rules, and disk asset existence.
4. Minimal integration patch for `InfiniteChunkManager.ts` & `WorldForgeView.tsx` adding the Hybrid Style switcher, Shift+Click DM prop/building placement brush, and ZIP export button.
```

---

## PROMPT #3 (Bonus) — Web Audio Procedural Medieval Soundscape & SFX (`src/audio/soundEngine.ts`)

```markdown
Create a zero-dependency Web Audio API procedural sound engine in `src/audio/soundEngine.ts` (plus headless-safe `src/audio/soundEngine.test.ts` with `node:test`) for Misty Realms: Living Worlds:
- Safe lazy AudioContext unlock, `localStorage` mute/volume (`misty_realms_audio_v1`).
- Looping ambience modes: `setAmbience('tavern' | 'world' | 'arena' | 'off')` (hearth crackle + soft lute drone / alpine wind / arena drum).
- Crisp SFX: `playSfx('door' | 'dice' | 'crit' | 'fumble' | 'hit' | 'potion' | 'victory' | 'click')`.
```
