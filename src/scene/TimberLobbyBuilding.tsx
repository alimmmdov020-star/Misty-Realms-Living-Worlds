import { useEffect, useMemo, useRef, useState } from 'react';
import { ThreeEvent, useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { createDracoGltfLoader } from './dracoGltfLoader';
import { detectSoftwareWebGL } from './glPerf';
import {
  TAVERN_DOOR_HINGE_SIGN,
  TavernDoorId,
  useTavernLayoutStore,
} from '../store/useTavernLayoutStore';
import { useLandingStore } from '../store/useLandingStore';
import { playSfx } from '../audio/soundEngine';

const DOOR_NAMES = new Set<TavernDoorId>([
  'Door_Entry_L',
  'Door_Entry_R',
  'Door_Room_01',
  'Door_Room_02',
  'Door_Room_03',
  'Door_Room_04',
  'Door_Room_05',
]);

function findDoorAncestor(obj: THREE.Object3D | null): TavernDoorId | null {
  let cur: THREE.Object3D | null = obj;
  while (cur) {
    if (DOOR_NAMES.has(cur.name as TavernDoorId)) {
      return cur.name as TavernDoorId;
    }
    cur = cur.parent;
  }
  return null;
}

const cachedScenes: Partial<Record<string, THREE.Group>> = {};
const loadPromises: Partial<Record<string, Promise<THREE.Group>>> = {};
let masterAvailable: boolean | null = null;

async function checkGlbAvailable(url: string): Promise<boolean> {
  try {
    const res = await fetch(url, { method: 'HEAD' });
    if (!res.ok) return false;
    const ct = res.headers.get('content-type') ?? '';
    return !ct.includes('text/html');
  } catch {
    return false;
  }
}

function loadGlbScene(url: string): Promise<THREE.Group> {
  const existing = cachedScenes[url];
  if (existing) return Promise.resolve(existing);
  const inflight = loadPromises[url];
  if (inflight) return inflight;

  const loader = createDracoGltfLoader();
  const promise = new Promise<THREE.Group>((resolve, reject) => {
    loader.load(
      url,
      (gltf) => {
        cachedScenes[url] = gltf.scene;
        resolve(gltf.scene);
      },
      undefined,
      (err) => {
        delete loadPromises[url];
        reject(err);
      }
    );
  });
  loadPromises[url] = promise;
  return promise;
}

async function loadBestTimberLobby(preferExteriorFallback: boolean): Promise<{ scene: THREE.Group; isFallback: boolean }> {
  if (masterAvailable === null) {
    masterAvailable = await checkGlbAvailable('./models/timber_lobby_master.glb');
  }
  if (masterAvailable) {
    try {
      const scene = await loadGlbScene('./models/timber_lobby_master.glb');
      return { scene, isFallback: false };
    } catch {
      masterAvailable = false;
    }
  }
  const fallbackUrl = preferExteriorFallback
    ? './models/tavern_lobby_exterior_hero.glb'
    : './models/tavern_lobby_interior_shell.glb';
  const scene = await loadGlbScene(fallbackUrl);
  return { scene, isFallback: true };
}

/**
 * Renders `timber_lobby_master.glb` at exact (0,0,0) with ALL 7 doors (`Door_Entry_L/R` & `Door_Room_01..05`)
 * smoothly swinging open/closed on their real wrought-iron hinge axes when clicked.
 * Falls back seamlessly to `tavern_lobby_interior_shell.glb` / `tavern_lobby_exterior_hero.glb` when the
 * 34 MB master file is omitted from web preview builds.
 */
const CUTAWAY_PLANE = new THREE.Plane(new THREE.Vector3(0, -1, 0), 3.35);

export function TimberLobbyBuilding({
  onEnterFromExterior,
  worldMode = false,
  cutawayEnabled = false,
  onFallbackStateChange,
}: {
  onEnterFromExterior?: () => void;
  /** When true (inside World Forge open world), clicking doors swings them open in-place without switching scenes */
  worldMode?: boolean;
  /** When true, slices off the 2nd floor & ceiling cleanly above Y=3.35m for unobstructed top-down 3-table viewing */
  cutawayEnabled?: boolean;
  /** Reports whether the closed exterior hero fallback is active instead of the full enterable master `.glb` */
  onFallbackStateChange?: (isFallback: boolean) => void;
}) {
  const [sceneClone, setSceneClone] = useState<THREE.Group | null>(null);
  const [isFallbackScene, setIsFallbackScene] = useState(false);
  const isSoftwareGl = useMemo(() => detectSoftwareWebGL(), []);
  const doorNodesRef = useRef<Partial<Record<TavernDoorId, THREE.Object3D>>>({});
  const baseYawRef = useRef<Partial<Record<TavernDoorId, number>>>({});

  const lobbyStage = useLandingStore((s) => s.lobbyStage);
  const openDoors = useTavernLayoutStore((s) => s.openDoors);
  const toggleDoor = useTavernLayoutStore((s) => s.toggleDoor);
  const setFrontDoorsOpen = useTavernLayoutStore((s) => s.setFrontDoorsOpen);

  // In World Forge open world, never render the plain beige interior-only box as an outdoor building:
  // use the real stylized Meshy exterior hero tavern whenever `timber_lobby_master.glb` is absent!
  const preferExteriorFallback = worldMode || lobbyStage === 'exterior';

  useEffect(() => {
    let cancelled = false;
    loadBestTimberLobby(preferExteriorFallback)
      .then(({ scene: master, isFallback }) => {
        if (cancelled) return;
        const cloned = master.clone(true);
        const foundDoors: Partial<Record<TavernDoorId, THREE.Object3D>> = {};
        const baseYaws: Partial<Record<TavernDoorId, number>> = {};

        if (isFallback && preferExteriorFallback) {
          // Ground & scale the Meshy exterior hero building cleanly onto the courtyard
          const box = new THREE.Box3().setFromObject(cloned);
          const size = new THREE.Vector3();
          const center = new THREE.Vector3();
          box.getSize(size);
          box.getCenter(center);
          if (size.y > 0.01) {
            const scale = 11.2 / size.y;
            cloned.scale.setScalar(scale);
            cloned.position.set(-center.x * scale, -box.min.y * scale, -center.z * scale);
          }
        }

        cloned.traverse((child) => {
          if (DOOR_NAMES.has(child.name as TavernDoorId)) {
            const id = child.name as TavernDoorId;
            foundDoors[id] = child;
            baseYaws[id] = child.rotation.y;
          }
          if (child instanceof THREE.Mesh) {
            child.castShadow = !isSoftwareGl;
            child.receiveShadow = true;
            // Clone materials so local clipping planes only affect this building instance
            if (Array.isArray(child.material)) {
              child.material = child.material.map((m) => m.clone());
            } else if (child.material) {
              child.material = child.material.clone();
            }
          }
        });

        doorNodesRef.current = foundDoors;
        baseYawRef.current = baseYaws;
        setIsFallbackScene(isFallback);
        onFallbackStateChange?.(isFallback);
        setSceneClone(cloned);
      })
      .catch((err) => {
        console.warn('Failed to load tavern lobby shell:', err);
      });

    return () => {
      cancelled = true;
    };
  }, [preferExteriorFallback, onFallbackStateChange]);

  // Apply or remove the clean horizontal 2nd-floor cutaway clipping plane whenever cutawayEnabled changes
  useEffect(() => {
    if (!sceneClone) return;
    const planes = cutawayEnabled && !preferExteriorFallback ? [CUTAWAY_PLANE] : [];
    sceneClone.traverse((child) => {
      if (!(child instanceof THREE.Mesh)) return;
      const mats = Array.isArray(child.material) ? child.material : [child.material];
      for (const mat of mats) {
        if (!mat) continue;
        mat.clippingPlanes = planes;
        mat.clipShadows = planes.length > 0;
        mat.needsUpdate = true;
      }
    });
  }, [sceneClone, cutawayEnabled, preferExteriorFallback]);

  useFrame((_, delta) => {
    const nodes = doorNodesRef.current;
    const bases = baseYawRef.current;
    (Object.keys(nodes) as TavernDoorId[]).forEach((doorId) => {
      const node = nodes[doorId];
      if (!node) return;
      const baseYaw = bases[doorId] ?? 0;
      const isOpen = openDoors[doorId];
      const targetYaw = baseYaw + (isOpen ? TAVERN_DOOR_HINGE_SIGN[doorId] * 1.48 : 0);
      node.rotation.y = THREE.MathUtils.damp(node.rotation.y, targetYaw, 7.5, delta);
    });
  });

  const handleClick = (e: ThreeEvent<MouseEvent>) => {
    if (e.delta > 6) return;
    const doorId = findDoorAncestor(e.object);
    if (!doorId) return;

    e.stopPropagation();
    playSfx('door');

    // In World Forge open world, clicking either front double door swings BOTH entry doors open/closed together!
    if (worldMode && (doorId === 'Door_Entry_L' || doorId === 'Door_Entry_R')) {
      const nextOpen = !(openDoors.Door_Entry_L && openDoors.Door_Entry_R);
      setFrontDoorsOpen(nextOpen);
      return;
    }

    // If clicking the front double doors from outside in Lobby Exterior view, swing BOTH front doors open and enter!
    if (!worldMode && lobbyStage === 'exterior' && (doorId === 'Door_Entry_L' || doorId === 'Door_Entry_R')) {
      setFrontDoorsOpen(true);
      if (onEnterFromExterior) {
        window.setTimeout(() => {
          onEnterFromExterior();
        }, 340);
      }
      return;
    }

    toggleDoor(doorId);
  };

  const handlePointerMove = (e: ThreeEvent<PointerEvent>) => {
    const doorId = findDoorAncestor(e.object);
    if (doorId) {
      e.stopPropagation();
      document.body.style.cursor = 'pointer';
    }
  };

  const handlePointerOut = () => {
    document.body.style.cursor = 'auto';
  };

  return (
    <group name="TimberLobbyMasterBuilding">
      {sceneClone && (
        <primitive
          object={sceneClone}
          onClick={handleClick}
          onPointerMove={handlePointerMove}
          onPointerOut={handlePointerOut}
        />
      )}

      {/* Warm Cozy Interior Guest Room Lights behind Door_Room_01..05 (active only when door opens on GPU) */}
      {!isFallbackScene && !isSoftwareGl && (lobbyStage === 'interior' || worldMode) && (
        <>
          {openDoors.Door_Room_01 && (
            <pointLight position={[-5.2, 2.1, -7.6]} color="#ffc478" intensity={4.5} distance={7.5} decay={1.8} />
          )}
          {openDoors.Door_Room_02 && (
            <pointLight position={[5.2, 2.1, -7.6]} color="#ffc478" intensity={4.5} distance={7.5} decay={1.8} />
          )}
          {openDoors.Door_Room_03 && (
            <pointLight position={[-5.0, 5.3, -7.6]} color="#ffc478" intensity={4.0} distance={7.0} decay={1.8} />
          )}
          {openDoors.Door_Room_04 && (
            <pointLight position={[0.0, 5.3, -7.6]} color="#ffc478" intensity={4.0} distance={7.0} decay={1.8} />
          )}
          {openDoors.Door_Room_05 && (
            <pointLight position={[5.0, 5.3, -7.6]} color="#ffc478" intensity={4.0} distance={7.0} decay={1.8} />
          )}
        </>
      )}
    </group>
  );
}
