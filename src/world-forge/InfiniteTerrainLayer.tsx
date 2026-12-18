import { useEffect, useMemo, useRef } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import type { FlattenPad } from './dmWorldBuilderEngine';
import { InfiniteChunkManager } from './InfiniteChunkManager';
import { InfiniteWorldSampler } from './worldSampler';
import {
  createPolyHavenTerrainMaterial,
  createWorldSkyMaterial,
  createWorldWaterMaterial,
  type ForgeAtmosphereTheme,
} from './terrainShaders';

interface InfiniteTerrainLayerProps {
  sampler: InfiniteWorldSampler;
  flattenPads: readonly FlattenPad[];
  renderRadius: number;
  soft: boolean;
  theme: ForgeAtmosphereTheme;
}

export function InfiniteTerrainLayer({
  sampler,
  flattenPads,
  renderRadius,
  soft,
  theme,
}: InfiniteTerrainLayerProps) {
  const { gl, scene } = useThree();
  const managerRef = useRef<InfiniteChunkManager | null>(null);
  const terrain = useMemo(
    () => createPolyHavenTerrainMaterial(gl, sampler.getWaterLevel()),
    [gl, sampler],
  );
  const water = useMemo(() => createWorldWaterMaterial(theme), [theme]);

  useEffect(() => {
    const manager = new InfiniteChunkManager(
      sampler,
      terrain.material,
      water,
      'stylized-pbr',
      flattenPads,
    );
    manager.prewarmAround(0, 0, 2);
    scene.add(manager.rootGroup);
    managerRef.current = manager;

    return () => {
      scene.remove(manager.rootGroup);
      manager.dispose();
      terrain.dispose();
      water.dispose();
      managerRef.current = null;
    };
  }, [sampler, scene, terrain, water]);

  useEffect(() => {
    managerRef.current?.setFlattenPads(flattenPads);
  }, [flattenPads]);

  useFrame(({ camera }, delta) => {
    managerRef.current?.update(
      camera.position.x,
      camera.position.z,
      renderRadius,
      soft ? 1 : 2,
    );
    water.uniforms.uTime.value += Math.min(delta, 0.05);
  });

  return null;
}

export function WorldSky({ theme }: { theme: ForgeAtmosphereTheme }) {
  const material = useMemo(() => createWorldSkyMaterial(theme), [theme]);

  useEffect(() => () => material.dispose(), [material]);

  return (
    <mesh frustumCulled={false} renderOrder={-1000}>
      <sphereGeometry args={[2900, 32, 16]} />
      <primitive object={material} attach="material" />
    </mesh>
  );
}
