# Misty Realms: Living Worlds

A browser-based 3D tabletop fantasy game made for OpenGame Jam. Explore the tavern hub, play a story-driven tabletop session, enter a tactical arena, or generate a living world.

## Run locally

```sh
npm ci
npm run dev
```

Open the local URL printed by Vite. Add `?lang=az` to launch with Azerbaijani UI. The app requires a WebGL-capable browser; audio starts after the first user interaction.

## Game modes

- **Story Table** — run a tabletop story with cards, dice, party settings, and a DM/player role.
- **Arena & VS** — configure a hero, opponent, and arena before tactical combat.
- **DM World** — explore and shape a procedurally generated world. The World Atlas and Building Studio are also available from the hub navigation.

Use **Play** in the tavern hub to open the mode setup. The hub's **Walk** control enables first-person WASD movement; drag to orbit the camera and scroll to zoom.

## Build

```sh
npm run build
```

The build performs the TypeScript check and creates the static site in `dist/`.
