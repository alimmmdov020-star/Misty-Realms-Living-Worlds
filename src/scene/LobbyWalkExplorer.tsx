import { useEffect, useRef, useState } from 'react';
import { useFrame, useThree } from '@react-three/fiber';
import * as THREE from 'three';
import { AssetModelLoader } from './AssetModelLoader';
import { PLAYER_ROSTER_CHARACTERS } from '../engine/characterRoster';

const WALK_BOUNDS = {
  minX: -7.1,
  maxX: 6.3,
  minZ: -6.2,
  maxZ: 6.1,
};

/**
 * Keyboard (WASD / Arrows / Shift) + Mouse-Drag 3rd/1st-Person Character Inspector inside the Tavern Hall.
 * Lets the player freely walk around every corner, table, bar counter, and wall shelf to inspect grounding & scale.
 */
export function LobbyWalkExplorer() {
  const { camera, gl } = useThree();
  const charGroupRef = useRef<THREE.Group>(null);

  const posRef = useRef(new THREE.Vector3(-0.25, 0, 4.65));
  const yawRef = useRef(0); // 0 = facing North (-Z toward bar & tables)
  const pitchRef = useRef(0.24);
  const camDistRef = useRef(2.85);
  const charFacingRef = useRef(Math.PI);

  const keysRef = useRef<Record<string, boolean>>({});
  const dragRef = useRef<{ active: boolean; lastX: number; lastY: number }>({
    active: false,
    lastX: 0,
    lastY: 0,
  });

  const [isMoving, setIsMoving] = useState(false);
  const [isFirstPerson, setIsFirstPerson] = useState(false);
  const movingStateRef = useRef(false);
  const firstPersonStateRef = useRef(false);

  const tmpForward = useRef(new THREE.Vector3()).current;
  const tmpRight = useRef(new THREE.Vector3()).current;
  const tmpMove = useRef(new THREE.Vector3()).current;
  const tmpCamTarget = useRef(new THREE.Vector3()).current;
  const tmpLookTarget = useRef(new THREE.Vector3()).current;

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      keysRef.current[e.code] = true;
    };
    const onKeyUp = (e: KeyboardEvent) => {
      keysRef.current[e.code] = false;
    };
    const onBlur = () => {
      keysRef.current = {};
      dragRef.current.active = false;
    };

    const dom = gl.domElement;
    const onPointerDown = (e: PointerEvent) => {
      if (e.button !== 0 && e.button !== 2) return;
      dragRef.current = { active: true, lastX: e.clientX, lastY: e.clientY };
      dom.style.cursor = 'grabbing';
    };
    const onPointerMove = (e: PointerEvent) => {
      if (!dragRef.current.active) return;
      const dx = e.clientX - dragRef.current.lastX;
      const dy = e.clientY - dragRef.current.lastY;
      dragRef.current.lastX = e.clientX;
      dragRef.current.lastY = e.clientY;
      yawRef.current -= dx * 0.0055;
      pitchRef.current = THREE.MathUtils.clamp(pitchRef.current + dy * 0.0042, -0.35, 1.05);
    };
    const onPointerUp = () => {
      if (!dragRef.current.active) return;
      dragRef.current.active = false;
      dom.style.cursor = 'grab';
    };
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      camDistRef.current = THREE.MathUtils.clamp(camDistRef.current + e.deltaY * 0.0028, 0.0, 5.2);
    };

    dom.style.cursor = 'grab';
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    window.addEventListener('blur', onBlur);
    dom.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('pointermove', onPointerMove);
    window.addEventListener('pointerup', onPointerUp);
    dom.addEventListener('wheel', onWheel, { passive: false });

    return () => {
      dom.style.cursor = 'auto';
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      window.removeEventListener('blur', onBlur);
      dom.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('pointermove', onPointerMove);
      window.removeEventListener('pointerup', onPointerUp);
      dom.removeEventListener('wheel', onWheel);
    };
  }, [gl]);

  useFrame((_, delta) => {
    const dt = Math.min(delta, 0.08);
    const keys = keysRef.current;

    // Q / E keyboard camera turn
    if (keys.KeyQ) yawRef.current += 1.9 * dt;
    if (keys.KeyE) yawRef.current -= 1.9 * dt;

    const fwd = (keys.KeyW || keys.ArrowUp ? 1 : 0) - (keys.KeyS || keys.ArrowDown ? 1 : 0);
    const strafe = (keys.KeyD || keys.ArrowRight ? 1 : 0) - (keys.KeyA || keys.ArrowLeft ? 1 : 0);

    tmpForward.set(-Math.sin(yawRef.current), 0, -Math.cos(yawRef.current));
    tmpRight.set(Math.cos(yawRef.current), 0, -Math.sin(yawRef.current));
    tmpMove.set(0, 0, 0).addScaledVector(tmpForward, fwd).addScaledVector(tmpRight, strafe);

    const movingNow = tmpMove.lengthSq() > 0.001;
    if (movingNow !== movingStateRef.current) {
      movingStateRef.current = movingNow;
      setIsMoving(movingNow);
    }

    if (movingNow) {
      tmpMove.normalize();
      const speed = keys.ShiftLeft || keys.ShiftRight ? 4.8 : 2.9;
      posRef.current.x = THREE.MathUtils.clamp(
        posRef.current.x + tmpMove.x * speed * dt,
        WALK_BOUNDS.minX,
        WALK_BOUNDS.maxX
      );
      posRef.current.z = THREE.MathUtils.clamp(
        posRef.current.z + tmpMove.z * speed * dt,
        WALK_BOUNDS.minZ,
        WALK_BOUNDS.maxZ
      );

      // Smoothly turn the character mesh toward the walking direction
      const targetAngle = Math.atan2(tmpMove.x, tmpMove.z);
      const diff = Math.atan2(
        Math.sin(targetAngle - charFacingRef.current),
        Math.cos(targetAngle - charFacingRef.current)
      );
      charFacingRef.current += diff * (1 - Math.exp(-10 * dt));
    }

    if (charGroupRef.current) {
      charGroupRef.current.position.copy(posRef.current);
      charGroupRef.current.rotation.y = charFacingRef.current;
    }

    const dist = camDistRef.current;
    const fpNow = dist < 0.45;
    if (fpNow !== firstPersonStateRef.current) {
      firstPersonStateRef.current = fpNow;
      setIsFirstPerson(fpNow);
    }

    const eyeHeight = 1.56;
    if (fpNow) {
      // First-person eye-level inspection
      tmpCamTarget.set(posRef.current.x, eyeHeight, posRef.current.z);
      tmpLookTarget.set(
        posRef.current.x - Math.sin(yawRef.current) * 3.0,
        eyeHeight - Math.sin(pitchRef.current) * 2.2,
        posRef.current.z - Math.cos(yawRef.current) * 3.0
      );
    } else {
      // Smooth third-person over-the-shoulder camera
      const horiz = Math.cos(pitchRef.current) * dist;
      const vert = Math.sin(pitchRef.current) * dist;
      const cx = THREE.MathUtils.clamp(posRef.current.x + Math.sin(yawRef.current) * horiz, -7.45, 7.45);
      const cy = THREE.MathUtils.clamp(1.42 + vert, 0.75, 5.8);
      const cz = THREE.MathUtils.clamp(posRef.current.z + Math.cos(yawRef.current) * horiz, -6.55, 6.65);
      tmpCamTarget.set(cx, cy, cz);
      tmpLookTarget.set(posRef.current.x, 1.32, posRef.current.z);
    }

    const alpha = 1 - Math.exp(-10 * dt);
    camera.position.lerp(tmpCamTarget, alpha);
    camera.lookAt(tmpLookTarget);

    if (camera instanceof THREE.PerspectiveCamera && Math.abs(camera.fov - 56) > 0.1) {
      camera.fov = THREE.MathUtils.damp(camera.fov, 56, 6, dt);
      camera.updateProjectionMatrix();
    }
  });

  const explorerModel = PLAYER_ROSTER_CHARACTERS[1]?.targetGlbPath ?? './models/external/hero_fryingpan_adventurer_rigged.glb';

  return (
    <group ref={charGroupRef} position={[posRef.current.x, 0, posRef.current.z]} visible={!isFirstPerson}>
      <AssetModelLoader
        url={explorerModel}
        targetHeightMeters={1.62}
        playAnimation={isMoving ? 'Walk' : 'Idle'}
        castShadow
        receiveShadow
      />
      {/* Subtle ground ring under controlled explorer so player always spots their footing */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.018, 0]}>
        <ringGeometry args={[0.36, 0.44, 28]} />
        <meshBasicMaterial color="#fbbf24" transparent opacity={0.62} depthWrite={false} />
      </mesh>
    </group>
  );
}
