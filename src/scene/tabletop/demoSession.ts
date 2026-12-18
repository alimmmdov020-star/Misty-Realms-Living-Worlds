import { createDemoBlueprint, sampleFlattenedHeight } from './tabletopBlueprint';
import { getWorldSampler } from './tabletopSampler';
import { useTabletopMapStore, type PlayerMapState } from '../../store/useTabletopMapStore';

export interface DemoHeroSeed {
  id: string;
  name: string;
  color: string;
  x: number;
  z: number;
  vision: number;
}

export const DEMO_HEROES: DemoHeroSeed[] = [
  { id: 'p-aylin', name: 'Aylin', color: '#b88cff', x: 6, z: 26, vision: 110 },
  { id: 'p-rustam', name: 'Rustam', color: '#ffb347', x: -58, z: 38, vision: 95 },
  { id: 'p-nigar', name: 'Nigar', color: '#4fe3c1', x: 140, z: -62, vision: 90 },
];

/** Loads the sample Mode 3 world + a 3-hero party, each with their own fog of war. */
export function initializeDemoSession(): void {
  const store = useTabletopMapStore.getState();
  if (store.activeBlueprint) return;
  const blueprint = createDemoBlueprint();
  const sampler = getWorldSampler(blueprint.seed);
  store.setBlueprint(blueprint);
  const players: PlayerMapState[] = DEMO_HEROES.map((h) => ({
    playerId: h.id,
    name: h.name,
    color: h.color,
    x: h.x,
    y: sampleFlattenedHeight(h.x, h.z, blueprint, sampler),
    z: h.z,
    visionRadius: h.vision,
    revealedZones: [{ x: h.x, z: h.z, radius: h.vision }],
  }));
  store.setPlayers(players);
}

