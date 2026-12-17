import { useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import * as SkeletonUtils from 'three/examples/jsm/utils/SkeletonUtils.js';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import { ShowcaseModelItem } from '../data/meshyShowcaseCatalog';
import { AssetModelLoader } from './AssetModelLoader';

export type ShowcaseLightingPreset = 'tavern' | 'museum' | 'arcane';

export interface MeshyShowcaseStageProps {
  model: ShowcaseModelItem;
  localGlbBuffer?: ArrayBuffer | null;
  onDiscoveredClips?: (clips: string[]) => void;
  autoSpin: boolean;
  spinSpeed: number;
  activeAnimation: string | null;
  wireframe: boolean;
  lightingPreset: ShowcaseLightingPreset;
  cameraResetNonce: number;
  onLoadingChange?: (loading: boolean) => void;
}

const LIGHTING_THEMES: Record<
  ShowcaseLightingPreset,
  {
    bg: string;
    fog: string;
    ambientColor: string;
    ambientIntensity: number;
    hemiSky: string;
    hemiGround: string;
    hemiIntensity: number;
    keyColor: string;
    keyIntensity: number;
    rimColor: string;
    rimIntensity: number;
    fillColor: string;
    fillIntensity: number;
    ringEmissive: string;
  }
> = {
  tavern: {
    bg: '#110d0b',
    fog: '#110d0b',
    ambientColor: '#ffecd4',
    ambientIntensity: 0.95,
    hemiSky: '#fff0d6',
    hemiGround: '#38251a',
    hemiIntensity: 1.15,
    keyColor: '#ffe0b3',
    keyIntensity: 2.75,
    rimColor: '#82bcff',
    rimIntensity: 1.85,
    fillColor: '#ffb370',
    fillIntensity: 1.2,
    ringEmissive: '#d99a36',
  },
  museum: {
    bg: '#16181f',
    fog: '#16181f',
    ambientColor: '#ffffff',
    ambientIntensity: 1.05,
    hemiSky: '#f8faff',
    hemiGround: '#323642',
    hemiIntensity: 1.2,
    keyColor: '#fff8ef',
    keyIntensity: 2.7,
    rimColor: '#9bc4ff',
    rimIntensity: 1.55,
    fillColor: '#e9effc',
    fillIntensity: 1.1,
    ringEmissive: '#c4a66a',
  },
  arcane: {
    bg: '#0b0c17',
    fog: '#0b0c17',
    ambientColor: '#ccd6ff',
    ambientIntensity: 0.85,
    hemiSky: '#b9c6ff',
    hemiGround: '#241838',
    hemiIntensity: 1.05,
    keyColor: '#e6f0ff',
    keyIntensity: 2.45,
    rimColor: '#b084ff',
    rimIntensity: 2.35,
    fillColor: '#4be2f2',
    fillIntensity: 1.3,
    ringEmissive: '#8d6bff',
  },
};

function PedestalBase({ ringEmissive }: { ringEmissive: string }) {
  const tickAngles = useMemo(
    () => Array.from({ length: 24 }, (_, idx) => (idx / 24) * Math.PI * 2),
    []
  );

  return (
    <group position={[0, 0, 0]}>
      {/* Main carved dark basalt turntable platter */}
      <mesh position={[0, -0.11, 0]} receiveShadow>
        <cylinderGeometry args={[1.68, 1.84, 0.22, 64]} />
        <meshStandardMaterial color="#1d1816" roughness={0.78} metalness={0.18} />
      </mesh>

      {/* Lower plinth tier */}
      <mesh position={[0, -0.29, 0]} receiveShadow>
        <cylinderGeometry args={[1.94, 2.08, 0.16, 64]} />
        <meshStandardMaterial color="#14100f" roughness={0.86} metalness={0.12} />
      </mesh>

      {/* Outer brushed brass trim ring */}
      <mesh position={[0, -0.005, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[1.66, 0.022, 14, 96]} />
        <meshStandardMaterial
          color="#d2a354"
          roughness={0.32}
          metalness={0.84}
          emissive={ringEmissive}
          emissiveIntensity={0.22}
        />
      </mesh>

      {/* Inner arcane dial ring */}
      <mesh position={[0, 0.003, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <ringGeometry args={[1.22, 1.27, 64]} />
        <meshStandardMaterial
          color="#cfa257"
          emissive={ringEmissive}
          emissiveIntensity={0.45}
          roughness={0.35}
          metalness={0.7}
        />
      </mesh>

      {/* Radial compass tick marks */}
      {tickAngles.map((angle, i) => {
        const major = i % 6 === 0;
        const r = 1.46;
        return (
          <mesh
            key={i}
            position={[Math.cos(angle) * r, 0.004, Math.sin(angle) * r]}
            rotation={[0, -angle, 0]}
          >
            <boxGeometry args={[major ? 0.15 : 0.07, 0.006, major ? 0.032 : 0.018]} />
            <meshStandardMaterial
              color="#dfb567"
              emissive={ringEmissive}
              emissiveIntensity={major ? 0.55 : 0.25}
              metalness={0.75}
              roughness={0.3}
            />
          </mesh>
        );
      })}

      {/* Soft dark studio floor halo */}
      <mesh position={[0, -0.372, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <circleGeometry args={[14, 48]} />
        <meshStandardMaterial color="#0c0908" roughness={0.95} metalness={0.04} />
      </mesh>
    </group>
  );
}

function LoadingPedestalBeacon() {
  const ringRef = useRef<THREE.Mesh>(null);
  useFrame((_, delta) => {
    if (ringRef.current) {
      ringRef.current.rotation.z += delta * 2.1;
    }
  });
  return (
    <group position={[0, 0.9, 0]}>
      <mesh ref={ringRef} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.48, 0.035, 12, 36, Math.PI * 1.4]} />
        <meshStandardMaterial
          color="#eab354"
          emissive="#f59e0b"
          emissiveIntensity={0.95}
          roughness={0.25}
          metalness={0.6}
        />
      </mesh>
    </group>
  );
}

/**
 * Ensures wide models (like the Hero Tavern, Interior Shell, 8-leg Spider Bosses, or Winged Dragon)
 * never spill outside the circular brass pedestal, and applies optional wireframe mode cleanly.
 */
function PedestalFitAndWireframeGroup({
  modelKey,
  wireframe,
  maxDiameter = 2.68,
  maxHeight = 2.35,
  children,
}: {
  modelKey: string;
  wireframe: boolean;
  maxDiameter?: number;
  maxHeight?: number;
  children: React.ReactNode;
}) {
  const groupRef = useRef<THREE.Group>(null);
  const fittedRef = useRef<string | null>(null);

  useEffect(() => {
    fittedRef.current = null;
    if (groupRef.current) {
      groupRef.current.scale.set(1, 1, 1);
      groupRef.current.position.set(0, 0, 0);
    }
  }, [modelKey]);

  const syncMeshState = () => {
    const root = groupRef.current;
    if (!root) return;

    let meshCount = 0;
    root.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        meshCount += 1;
        const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
        mats.forEach((m) => {
          if (m && 'wireframe' in m) {
            (m as THREE.MeshStandardMaterial).wireframe = wireframe;
          }
        });
      }
    });

    // Only compute fit once actual GLB meshes have mounted (skip while LoadingPedestalBeacon is active)
    if (meshCount > 0 && fittedRef.current !== modelKey) {
      const hasNormalizedGroup = root.children.some((c) =>
        c.children.some((inner) => inner.name.startsWith('NormalizedGLB:'))
      );
      if (hasNormalizedGroup) {
        root.scale.set(1, 1, 1);
        root.position.set(0, 0, 0);
        root.updateMatrixWorld(true);
        const box = new THREE.Box3().setFromObject(root);
        const size = new THREE.Vector3();
        box.getSize(size);
        const horizSpan = Math.max(size.x, size.z);
        const clampScale = Math.min(
          1,
          horizSpan > 0.01 ? maxDiameter / horizSpan : 1,
          size.y > 0.01 ? maxHeight / size.y : 1
        );
        root.scale.setScalar(clampScale);
        root.updateMatrixWorld(true);

        const clampedBox = new THREE.Box3().setFromObject(root);
        const center = new THREE.Vector3();
        clampedBox.getCenter(center);
        root.position.set(-center.x, -clampedBox.min.y, -center.z);
        fittedRef.current = modelKey;
      }
    }
  };

  useEffect(() => {
    syncMeshState();
    const t1 = window.setTimeout(syncMeshState, 120);
    const t2 = window.setTimeout(syncMeshState, 420);
    const t3 = window.setTimeout(syncMeshState, 1100);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      window.clearTimeout(t3);
    };
  }, [modelKey, wireframe, maxDiameter, maxHeight]);

  useFrame(() => {
    if (fittedRef.current !== modelKey) {
      syncMeshState();
    }
  });

  return <group ref={groupRef}>{children}</group>;
}

function LocalUploadedGlbModel({
  buffer,
  targetHeightMeters,
  activeAnimation,
  wireframe,
  onDiscoveredClips,
  onLoadingChange,
}: {
  buffer: ArrayBuffer;
  targetHeightMeters: number;
  activeAnimation: string | null;
  wireframe: boolean;
  onDiscoveredClips?: (clips: string[]) => void;
  onLoadingChange?: (loading: boolean) => void;
}) {
  const [parsed, setParsed] = useState<{
    root: THREE.Group;
    animations: THREE.AnimationClip[];
  } | null>(null);
  const mixerRef = useRef<THREE.AnimationMixer | null>(null);

  useEffect(() => {
    let cancelled = false;
    onLoadingChange?.(true);

    const loader = new GLTFLoader();
    loader.parse(
      buffer.slice(0),
      '',
      (gltf) => {
        if (cancelled) return;
        let hasSkinned = false;
        gltf.scene.traverse((obj) => {
          if ((obj as THREE.SkinnedMesh).isSkinnedMesh) hasSkinned = true;
        });

        const clone = (
          hasSkinned ? SkeletonUtils.clone(gltf.scene) : gltf.scene.clone(true)
        ) as THREE.Group;
        clone.updateMatrixWorld(true);

        const box = new THREE.Box3().setFromObject(clone);
        const size = new THREE.Vector3();
        box.getSize(size);
        const horizSpan = Math.max(size.x, size.z, 0.001);
        const scaleH = size.y > 0.001 ? targetHeightMeters / size.y : 1;
        const scaleW = 2.6 / horizSpan;
        const uniformScale = Math.min(scaleH, scaleW);
        clone.scale.multiplyScalar(uniformScale);
        clone.updateMatrixWorld(true);

        const scaledBox = new THREE.Box3().setFromObject(clone);
        const scaledCenter = new THREE.Vector3();
        scaledBox.getCenter(scaledCenter);
        clone.position.set(-scaledCenter.x, -scaledBox.min.y, -scaledCenter.z);

        clone.traverse((child) => {
          if (child instanceof THREE.Mesh) {
            child.castShadow = true;
            child.receiveShadow = true;
            if ((child as THREE.SkinnedMesh).isSkinnedMesh) {
              child.frustumCulled = false;
            }
          }
        });

        const wrapper = new THREE.Group();
        wrapper.add(clone);
        const clips = gltf.animations ?? [];
        onDiscoveredClips?.(clips.map((c) => c.name || 'Clip'));
        setParsed({ root: wrapper, animations: clips });
        onLoadingChange?.(false);
      },
      () => {
        if (!cancelled) {
          setParsed(null);
          onLoadingChange?.(false);
        }
      }
    );

    return () => {
      cancelled = true;
    };
  }, [buffer, targetHeightMeters, onDiscoveredClips, onLoadingChange]);

  useEffect(() => {
    if (!parsed) return;
    parsed.root.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
        mats.forEach((m) => {
          if (m && 'wireframe' in m) {
            (m as THREE.MeshStandardMaterial).wireframe = wireframe;
          }
        });
      }
    });
  }, [parsed, wireframe]);

  useEffect(() => {
    if (!parsed || !parsed.animations.length || !activeAnimation) {
      mixerRef.current?.stopAllAction();
      mixerRef.current = null;
      return;
    }
    const mixer = new THREE.AnimationMixer(parsed.root);
    const clip =
      parsed.animations.find(
        (c) => c.name.toLowerCase() === activeAnimation.toLowerCase()
      ) ?? parsed.animations[0];
    if (clip) {
      mixer.clipAction(clip).reset().play();
      mixerRef.current = mixer;
    }
    return () => {
      mixer.stopAllAction();
      mixer.uncacheRoot(parsed.root);
      mixerRef.current = null;
    };
  }, [parsed, activeAnimation]);

  useFrame((_, delta) => {
    mixerRef.current?.update(Math.min(delta, 0.05));
  });

  if (!parsed) return <LoadingPedestalBeacon />;
  return <primitive object={parsed.root} />;
}

function TurntableStageContent({
  model,
  localGlbBuffer,
  onDiscoveredClips,
  autoSpin,
  spinSpeed,
  activeAnimation,
  wireframe,
  lightingPreset,
  cameraResetNonce,
  onLoadingChange,
}: MeshyShowcaseStageProps) {
  const turntableRef = useRef<THREE.Group>(null);
  const controlsRef = useRef<OrbitControlsImpl | null>(null);
  const { camera, size } = useThree();
  const theme = LIGHTING_THEMES[lightingPreset];
  const isPortrait = size.width < size.height;

  // Frame camera smoothly for desktop studio & portrait mobile viewports
  useEffect(() => {
    if (turntableRef.current) {
      turntableRef.current.rotation.y = 0.28;
    }
    const baseDist = Math.max(model.cameraDistance, 4.35);
    const dist = isPortrait ? baseDist * 1.48 : baseDist * 1.14;
    const focusY = isPortrait
      ? Math.min(Math.max(model.targetHeightMeters * 0.44, 0.72), 1.15)
      : Math.min(Math.max(model.targetHeightMeters * 0.42, 0.68), 1.12);
    camera.position.set(dist * 0.54, focusY + dist * 0.27, dist * 0.84);
    if (controlsRef.current) {
      controlsRef.current.target.set(0, focusY, 0);
      controlsRef.current.update();
    } else {
      camera.lookAt(0, focusY, 0);
    }
  }, [model.id, model.cameraDistance, model.targetHeightMeters, cameraResetNonce, camera, isPortrait]);

  useFrame((_, delta) => {
    if (autoSpin && turntableRef.current) {
      turntableRef.current.rotation.y += Math.min(delta, 0.05) * 0.48 * spinSpeed;
    }
  });

  return (
    <>
      <color attach="background" args={[theme.bg]} />
      <fog attach="fog" args={[theme.fog, 14, 28]} />

      <ambientLight color={theme.ambientColor} intensity={theme.ambientIntensity} />
      <hemisphereLight
        args={[theme.hemiSky, theme.hemiGround, theme.hemiIntensity]}
      />

      {/* Primary Key Light */}
      <directionalLight
        position={[4.8, 7.2, 5.4]}
        color={theme.keyColor}
        intensity={theme.keyIntensity}
        castShadow
        shadow-mapSize={[1024, 1024]}
        shadow-camera-near={1}
        shadow-camera-far={22}
        shadow-camera-left={-3.5}
        shadow-camera-right={3.5}
        shadow-camera-top={3.5}
        shadow-camera-bottom={-3.5}
        shadow-bias={-0.0004}
      />

      {/* Sculpting Rim Light (highlights 3D silhouette as it spins 360°) */}
      <directionalLight
        position={[-5.2, 4.6, -4.8]}
        color={theme.rimColor}
        intensity={theme.rimIntensity}
      />

      {/* Soft Front-Left Bounce Fill (ensures dark goblin/armor textures remain crisp & legible) */}
      <pointLight
        position={[-3.2, 2.5, 4.2]}
        color={theme.fillColor}
        intensity={theme.fillIntensity}
        distance={16}
      />

      {/* Rotating Pedestal + Active Model */}
      <group ref={turntableRef}>
        <PedestalBase ringEmissive={theme.ringEmissive} />

        {localGlbBuffer ? (
          <LocalUploadedGlbModel
            buffer={localGlbBuffer}
            targetHeightMeters={model.targetHeightMeters}
            activeAnimation={activeAnimation}
            wireframe={wireframe}
            onDiscoveredClips={onDiscoveredClips}
            onLoadingChange={onLoadingChange}
          />
        ) : (
          <PedestalFitAndWireframeGroup
            key={model.id}
            modelKey={model.id}
            wireframe={wireframe}
            maxDiameter={2.65}
            maxHeight={2.3}
          >
            <AssetModelLoader
              url={model.glbUrl}
              targetHeightMeters={model.targetHeightMeters}
              pivotMode="bottom-center"
              playAnimation={activeAnimation ?? false}
              castShadow
              receiveShadow
              onLoadedStatusChange={(loaded) => onLoadingChange?.(!loaded)}
              fallback={<LoadingPedestalBeacon />}
            />
          </PedestalFitAndWireframeGroup>
        )}
      </group>

      <OrbitControls
        ref={controlsRef}
        enablePan={false}
        enableDamping
        dampingFactor={0.07}
        minDistance={2.1}
        maxDistance={12.0}
        minPolarAngle={0.18}
        maxPolarAngle={Math.PI * 0.485}
      />
    </>
  );
}

export function MeshyShowcaseStage(props: MeshyShowcaseStageProps) {
  return (
    <div className="showcase-canvas-host" data-testid="meshy-showcase-canvas">
      <Canvas
        shadows
        dpr={[1, 1.5]}
        camera={{ fov: 38, near: 0.1, far: 60, position: [2.8, 1.9, 4.2] }}
        gl={{ antialias: true, powerPreference: 'high-performance' }}
      >
        <TurntableStageContent {...props} />
      </Canvas>
    </div>
  );
}
