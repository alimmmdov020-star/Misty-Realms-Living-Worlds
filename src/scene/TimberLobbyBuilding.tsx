import { useEffect, useRef, useState } from 'react';
import { ThreeEvent, useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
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

let cachedMasterScene: THREE.Group | null = null;
let masterLoadPromise: Promise<THREE.Group> | null = null;

function loadMasterTimberLobby(): Promise<THREE.Group> {
  if (cachedMasterScene) return Promise.resolve(cachedMasterScene);
  if (masterLoadPromise) return masterLoadPromise;

  const loader = new GLTFLoader();
  masterLoadPromise = new Promise((resolve, reject) => {
    loader.load(
      './models/timber_lobby_master.glb',
      (gltf) => {
        cachedMasterScene = gltf.scene;
        resolve(gltf.scene);
      },
      undefined,
      (err) => {
        masterLoadPromise = null;
        reject(err);
      }
    );
  });
  return masterLoadPromise;
}

/**
 * Renders `timber_lobby_master.glb` at exact (0,0,0) with ALL 7 doors (`Door_Entry_L/R` & `Door_Room_01..05`)
 * smoothly swinging open/closed on their real wrought-iron hinge axes when clicked!
 */
export function TimberLobbyBuilding({
  onEnterFromExterior,
  worldMode = false,
}: {
  onEnterFromExterior?: () => void;
  /** When true (inside World Forge open world), clicking doors swings them open in-place without switching scenes */
  worldMode?: boolean;
}) {
  const [sceneClone, setSceneClone] = useState<THREE.Group | null>(null);
  const doorNodesRef = useRef<Partial<Record<TavernDoorId, THREE.Object3D>>>({});
  const baseYawRef = useRef<Partial<Record<TavernDoorId, number>>>({});

  const lobbyStage = useLandingStore((s) => s.lobbyStage);
  const openDoors = useTavernLayoutStore((s) => s.openDoors);
  const toggleDoor = useTavernLayoutStore((s) => s.toggleDoor);
  const setFrontDoorsOpen = useTavernLayoutStore((s) => s.setFrontDoorsOpen);

  useEffect(() => {
    let cancelled = false;
    loadMasterTimberLobby()
      .then((master) => {
        if (cancelled) return;
        const cloned = master.clone(true);
        const foundDoors: Partial<Record<TavernDoorId, THREE.Object3D>> = {};
        const baseYaws: Partial<Record<TavernDoorId, number>> = {};

        cloned.traverse((child) => {
          if (DOOR_NAMES.has(child.name as TavernDoorId)) {
            const id = child.name as TavernDoorId;
            foundDoors[id] = child;
            baseYaws[id] = child.rotation.y;
          }
          if (child instanceof THREE.Mesh) {
            child.castShadow = true;
            child.receiveShadow = true;
          }
        });

        doorNodesRef.current = foundDoors;
        baseYawRef.current = baseYaws;
        setSceneClone(cloned);
      })
      .catch((err) => {
        console.error('Failed to load timber_lobby_master.glb:', err);
      });

    return () => {
      cancelled = true;
    };
  }, []);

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

      {/* Warm Cozy Interior Guest Room Lights behind Door_Room_01..05 so opened rooms glow warmly */}
      {(lobbyStage === 'interior' || worldMode) && (
        <>
          <pointLight position={[-5.2, 2.1, -7.6]} color="#ffc478" intensity={4.5} distance={7.5} decay={1.8} />
          <pointLight position={[5.2, 2.1, -7.6]} color="#ffc478" intensity={4.5} distance={7.5} decay={1.8} />
          <pointLight position={[-5.0, 5.3, -7.6]} color="#ffc478" intensity={4.0} distance={7.0} decay={1.8} />
          <pointLight position={[0.0, 5.3, -7.6]} color="#ffc478" intensity={4.0} distance={7.0} decay={1.8} />
          <pointLight position={[5.0, 5.3, -7.6]} color="#ffc478" intensity={4.0} distance={7.0} decay={1.8} />
        </>
      )}
    </group>
  );
}
