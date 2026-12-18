import { useEffect, useMemo } from 'react';
import { useFrame } from '@react-three/fiber';
import { createEnchantedMapFrame, WELL_SIZE } from './enchantedFrameFactory';

interface TabletopMapFrameProps {
  width: number;
  depth: number;
}

/**
 * Hand-painted stylized dark-oak + aged-brass + glowing-cyan-rune enchanted diorama frame.
 * Scaled cleanly so its recessed well wraps the dynamic 3D tabletop map footprint without overlap.
 */
export function TabletopMapFrame({ width, depth }: TabletopMapFrameProps) {
  const handle = useMemo(() => createEnchantedMapFrame(), []);

  useEffect(() => {
    return () => {
      handle.dispose();
    };
  }, [handle]);

  useFrame(({ clock }) => {
    const pulse = 1.65 + Math.sin(clock.elapsedTime * 1.6) * 0.28;
    for (const mat of handle.runeMats) {
      mat.emissiveIntensity = pulse;
    }
  });

  // Fit recessed well (WELL_SIZE.width x WELL_SIZE.depth) smoothly around the tabletop map
  const sx = width / WELL_SIZE.width;
  const sz = depth / WELL_SIZE.depth;
  const sy = Math.min(sx, sz) * 0.92;

  return (
    <group position={[0, -0.022, 0]} scale={[sx, sy, sz]}>
      <primitive object={handle.group} />
    </group>
  );
}
