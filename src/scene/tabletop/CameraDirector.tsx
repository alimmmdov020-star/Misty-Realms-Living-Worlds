import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { useFrame, useThree } from '@react-three/fiber';
import { sampleFlattenedHeight, type WorldBlueprintV2 } from './tabletopBlueprint';
import { getWorldSampler } from './tabletopSampler';
import { useTabletopMapStore, worldToTabletopCoords } from '../../store/useTabletopMapStore';
import {
  MAP_ORIGIN,
  SCRY_EYE_HEIGHT,
  SCRY_WORLD_OFFSET_X,
  SEAT_CAMERA_POSITION,
  SEAT_CAMERA_TARGET,
  SEAT_FOV,
  TRANSITION_SECONDS,
} from './tabletopConstants';
import { getReliefProfile } from './tabletopTerrain';

const SCRY_DEFAULT_FOV = 72;
const PITCH_LIMIT = 1.3;

const easeIn = (u: number): number => u * u;
const easeOut = (u: number): number => 1 - Math.pow(1 - u, 3);
const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;

interface Pose {
  position: THREE.Vector3;
  target: THREE.Vector3;
  fov: number;
}

/**
 * Owns the camera in both map modes:
 *  - seated at the oak table (gentle mouse parallax)
 *  - first-person 360Â° scry view (drag / keys / wheel / auto-orbit)
 *  - the 1.2 s arcane dive and return between the two.
 */
export function CameraDirector() {
  const camera = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  const gl = useThree((s) => s.gl);

  const elapsed = useRef(0);
  const lastPhase = useRef<string>('idle');
  const lastActive = useRef<string | null>(null);
  const yaw = useRef(0);
  const pitch = useRef(0.0);
  const scryFov = useRef(SCRY_DEFAULT_FOV);
  const parallax = useRef(new THREE.Vector2());
  const keys = useRef<Set<string>>(new Set());
  const dragging = useRef(false);
  const lastCommit = useRef({ t: 0, yaw: 0 });
  const groundCache = useRef<{ key: string; y: number }>({ key: '', y: 0 });

  const tmpA = useRef(new THREE.Vector3());
  const tmpB = useRef(new THREE.Vector3());
  const seat = useRef<Pose>({ position: new THREE.Vector3(), target: new THREE.Vector3(), fov: SEAT_FOV });
  const hover = useRef<Pose>({ position: new THREE.Vector3(), target: new THREE.Vector3(), fov: 38 });

  /* ---------------------------- look input ---------------------------- */
  useEffect(() => {
    const el = gl.domElement;
    let lastX = 0;
    let lastY = 0;
    const canLook = (): boolean => {
      const s = useTabletopMapStore.getState();
      return s.mapViewMode === 'scrying' && s.transitionPhase === 'idle';
    };
    const commit = (): void => {
      const s = useTabletopMapStore.getState();
      if (s.activeScryPlayerId) s.setScryYaw(s.activeScryPlayerId, yaw.current);
    };
    const onDown = (e: PointerEvent): void => {
      if (!canLook()) return;
      dragging.current = true;
      lastX = e.clientX;
      lastY = e.clientY;
      el.setPointerCapture(e.pointerId);
    };
    const onMove = (e: PointerEvent): void => {
      if (!dragging.current || !canLook()) return;
      const k = scryFov.current / 70;
      yaw.current -= (e.clientX - lastX) * 0.0046 * k;
      pitch.current = THREE.MathUtils.clamp(pitch.current - (e.clientY - lastY) * 0.0036 * k, -PITCH_LIMIT, PITCH_LIMIT);
      lastX = e.clientX;
      lastY = e.clientY;
    };
    const onUp = (e: PointerEvent): void => {
      if (!dragging.current) return;
      dragging.current = false;
      if (el.hasPointerCapture(e.pointerId)) el.releasePointerCapture(e.pointerId);
      commit();
    };
    const onWheel = (e: WheelEvent): void => {
      if (!canLook()) return;
      e.preventDefault();
      scryFov.current = THREE.MathUtils.clamp(scryFov.current + e.deltaY * 0.04, 34, 90);
    };
    const onKeyDown = (e: KeyboardEvent): void => {
      keys.current.add(e.key.toLowerCase());
    };
    const onKeyUp = (e: KeyboardEvent): void => {
      keys.current.delete(e.key.toLowerCase());
    };
    el.addEventListener('pointerdown', onDown);
    el.addEventListener('pointermove', onMove);
    el.addEventListener('pointerup', onUp);
    el.addEventListener('pointercancel', onUp);
    el.addEventListener('wheel', onWheel, { passive: false });
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      el.removeEventListener('pointerdown', onDown);
      el.removeEventListener('pointermove', onMove);
      el.removeEventListener('pointerup', onUp);
      el.removeEventListener('pointercancel', onUp);
      el.removeEventListener('wheel', onWheel);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [gl]);

  /* ------------------------------ helpers ------------------------------ */
  const groundAt = (bp: WorldBlueprintV2, wx: number, wz: number): number => {
    const key = `${bp.id}|${wx.toFixed(2)}|${wz.toFixed(2)}`;
    if (groundCache.current.key !== key) {
      groundCache.current = { key, y: sampleFlattenedHeight(wx, wz, bp, getWorldSampler(bp.seed)) };
    }
    return groundCache.current.y;
  };

  const applyFov = (fov: number): void => {
    if (Math.abs(camera.fov - fov) > 0.01) {
      camera.fov = fov;
      camera.updateProjectionMatrix();
    }
  };

  const computeSeat = (aspect: number, pointer: THREE.Vector2): Pose => {
    const out = seat.current;
    const base = tmpA.current.set(SEAT_CAMERA_POSITION[0], SEAT_CAMERA_POSITION[1], SEAT_CAMERA_POSITION[2]);
    out.target.set(SEAT_CAMERA_TARGET[0], SEAT_CAMERA_TARGET[1], SEAT_CAMERA_TARGET[2]);
    const dir = base.sub(out.target);
    const d0 = dir.length();
    const tanHalf = Math.tan(THREE.MathUtils.degToRad(SEAT_FOV) / 2);
    // keep the whole 1.5 m frame visible on narrow (portrait) screens
    const needed = 2.1 / (2 * tanHalf * aspect);
    out.position.copy(out.target).add(dir.normalize().multiplyScalar(Math.max(d0, needed)));
    out.position.x += pointer.x * 0.07;
    out.position.y += pointer.y * 0.03;
    out.target.x += pointer.x * 0.02;
    out.fov = SEAT_FOV;
    return out;
  };

  const computeHover = (blueprint: WorldBlueprintV2, playerId: string): Pose => {
    const out = hover.current;
    const s = useTabletopMapStore.getState();
    const player = s.playerStates[playerId];
    const t = worldToTabletopCoords(player?.x ?? 0, player?.z ?? 0, s.focusBounds, s.tableSize);
    const profile = getReliefProfile(blueprint, s.focusBounds, s.tableSize);
    const h = player ? Math.max(sampleFlattenedHeight(player.x, player.z, blueprint, getWorldSampler(blueprint.seed)), blueprint.waterLevel) : 0;
    out.target.set(MAP_ORIGIN[0] + t.x, MAP_ORIGIN[1] + profile.toRelief(h) + 0.04, MAP_ORIGIN[2] + t.z);
    out.position.copy(out.target).add(tmpB.current.set(0, 0.17, 0.19));
    out.fov = 36;
    return out;
  };

  /* ------------------------------ frame loop ------------------------------ */
  useFrame((state, rawDt) => {
    const dt = Math.min(rawDt, 0.05);
    const s = useTabletopMapStore.getState();
    const aspect = state.size.width / state.size.height;
    const bp = s.activeBlueprint;

    // smooth mouse parallax (tabletop only)
    const targetPar = s.mapViewMode === 'tabletop' && s.transitionPhase === 'idle' ? state.pointer : new THREE.Vector2(0, 0);
    parallax.current.lerp(targetPar, 1 - Math.exp(-dt * 3));

    // new scry session -> initialise look direction from the player's POV state
    if (s.activeScryPlayerId !== lastActive.current) {
      lastActive.current = s.activeScryPlayerId;
      const pov = s.activeScryPlayerId ? s.scryStates[s.activeScryPlayerId] : undefined;
      if (pov) {
        yaw.current = pov.yaw;
        pitch.current = -0.04;
        scryFov.current = SCRY_DEFAULT_FOV;
      }
    }
    if (s.transitionPhase !== lastPhase.current) {
      if (s.transitionPhase !== 'idle') elapsed.current = 0;
      lastPhase.current = s.transitionPhase;
    }

    const activeId = s.activeScryPlayerId;
    const pov = activeId ? s.scryStates[activeId] : undefined;

    /* ---- transitions ---- */
    if (s.transitionPhase !== 'idle' && bp && activeId && pov) {
      elapsed.current += dt;
      const p = Math.min(1, elapsed.current / TRANSITION_SECONDS);
      s.setTransitionProgress(p);

      const seatPose = computeSeat(aspect, parallax.current);
      const hoverPose = computeHover(bp, activeId);
      const ground = groundAt(bp, pov.worldX, pov.worldZ);
      const eye = tmpA.current.set(SCRY_WORLD_OFFSET_X + pov.worldX, ground + SCRY_EYE_HEIGHT, pov.worldZ);
      const fwdX = -Math.sin(yaw.current);
      const fwdZ = -Math.cos(yaw.current);
      const highX = eye.x - fwdX * 12;
      const highY = eye.y + 26;
      const highZ = eye.z - fwdZ * 12;
      const highPitch = -1.05;
      const highFov = 84;

      const diving = s.transitionPhase === 'diving';
      if (!diving && elapsed.current <= dt * 1.01) s.setScryYaw(activeId, yaw.current);
      const first = p < 0.5;
      if (first) {
        const u = p / 0.5;
        if (diving) {
          // seat -> hover above the hero pin
          const e = easeIn(u);
          camera.position.lerpVectors(seatPose.position, hoverPose.position, e);
          const target = tmpB.current.lerpVectors(seatPose.target, hoverPose.target, e);
          applyFov(lerp(seatPose.fov, hoverPose.fov, e));
          camera.lookAt(target);
        } else {
          // eye -> rising into the sky
          const e = easeIn(u);
          camera.position.set(lerp(eye.x, highX, e), lerp(eye.y, highY, e), lerp(eye.z, highZ, e));
          camera.rotation.set(lerp(pitch.current, highPitch, e), yaw.current, 0, 'YXZ');
          applyFov(lerp(scryFov.current, highFov, e));
        }
      } else {
        const u = (p - 0.5) / 0.5;
        const e = easeOut(u);
        if (diving) {
          // sky -> eye level at the hero's exact coordinates
          camera.position.set(lerp(highX, eye.x, e), lerp(highY, eye.y, e), lerp(highZ, eye.z, e));
          camera.rotation.set(lerp(highPitch, pitch.current, e), yaw.current, 0, 'YXZ');
          applyFov(lerp(highFov, scryFov.current, e));
        } else {
          // hover above pin -> seated chair
          camera.position.lerpVectors(hoverPose.position, seatPose.position, e);
          const target = tmpB.current.lerpVectors(hoverPose.target, seatPose.target, e);
          applyFov(lerp(hoverPose.fov, seatPose.fov, e));
          camera.lookAt(target);
        }
      }
      if (p >= 1) s.finishTransition();
      return;
    }

    /* ---- first-person scry ---- */
    if (s.mapViewMode === 'scrying' && bp && activeId && pov) {
      const k = keys.current;
      const turn = 1.5 * dt * (scryFov.current / 70);
      if (k.has('arrowleft') || k.has('a') || k.has('q')) yaw.current += turn;
      if (k.has('arrowright') || k.has('d') || k.has('e')) yaw.current -= turn;
      if (k.has('arrowup') || k.has('w')) pitch.current = Math.min(PITCH_LIMIT, pitch.current + turn * 0.7);
      if (k.has('arrowdown') || k.has('s')) pitch.current = Math.max(-PITCH_LIMIT, pitch.current - turn * 0.7);
      if (s.scryAutoOrbit && !dragging.current) yaw.current -= 0.2 * dt;

      const ground = groundAt(bp, pov.worldX, pov.worldZ);
      camera.position.set(SCRY_WORLD_OFFSET_X + pov.worldX, ground + SCRY_EYE_HEIGHT, pov.worldZ);
      camera.rotation.set(pitch.current, yaw.current, 0, 'YXZ');
      applyFov(scryFov.current);

      const now = state.clock.elapsedTime;
      if (now - lastCommit.current.t > 0.15 && Math.abs(yaw.current - lastCommit.current.yaw) > 0.002) {
        lastCommit.current = { t: now, yaw: yaw.current };
        s.setScryYaw(activeId, yaw.current);
      }
      return;
    }

    /* ---- seated at the table ---- */
    // Yield camera control to SeatedFirstPersonCamera while seated on the oak table!
  });

  return null;
}

