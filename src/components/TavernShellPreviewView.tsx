import { useEffect, useMemo, useRef, useState } from 'react';
import { Canvas, useFrame, useThree } from '@react-three/fiber';
import { Html, OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib';
import {
  ArrowLeft,
  Camera,
  ChevronDown,
  ChevronUp,
  Eye,
  EyeOff,
  Globe,
  Hammer,
  Layers,
  MapPin,
  Palette,
} from 'lucide-react';
import {
  TavernShellStonePBR,
  TavernShellStylized,
  TavernStyle,
} from '../scene/MistyRealmsTavernShell';
import { TavernGlbPropsLayer } from '../scene/TavernGlbPropsLayer';
import {
  getAllTavernAnchors,
  TAVERN_CAMERA_PRESETS,
  TavernCameraPreset,
} from '../scene/tavernShellSpec';
import { detectSoftwareWebGL } from '../scene/glPerf';
import { useLandingStore } from '../store/useLandingStore';

const _targetPos = new THREE.Vector3();
const _targetLook = new THREE.Vector3();

function StudioEnvironment({ style }: { style: TavernStyle }) {
  const { gl, scene, invalidate } = useThree();

  useEffect(() => {
    const pmrem = new THREE.PMREMGenerator(gl);
    const room = new RoomEnvironment();
    const envRT = pmrem.fromScene(room, 0.04);
    scene.environment = envRT.texture;
    room.dispose();
    pmrem.dispose();
    invalidate();

    return () => {
      scene.environment = null;
      envRT.dispose();
    };
  }, [gl, scene, invalidate]);

  useEffect(() => {
    invalidate();
  }, [style, invalidate]);

  return null;
}

function CameraController({
  preset,
  transitionToken,
  isSoftwareGl,
}: {
  preset: TavernCameraPreset;
  transitionToken: number;
  isSoftwareGl: boolean;
}) {
  const controlsRef = useRef<OrbitControlsImpl | null>(null);
  const { camera, invalidate } = useThree();
  const isAnimatingRef = useRef(true);
  const desiredPosRef = useRef(new THREE.Vector3(...preset.position));
  const desiredTargetRef = useRef(new THREE.Vector3(...preset.target));

  useEffect(() => {
    desiredPosRef.current.set(...preset.position);
    desiredTargetRef.current.set(...preset.target);
    if (isSoftwareGl) {
      camera.position.copy(desiredPosRef.current);
      if (controlsRef.current) {
        controlsRef.current.target.copy(desiredTargetRef.current);
        controlsRef.current.update();
      }
      isAnimatingRef.current = false;
      invalidate();
    } else {
      isAnimatingRef.current = true;
      invalidate();
    }
  }, [preset, transitionToken, camera, isSoftwareGl, invalidate]);

  useFrame((_, delta) => {
    if (!isAnimatingRef.current || !controlsRef.current) return;
    const dt = Math.min(delta, 0.05);
    _targetPos.copy(desiredPosRef.current);
    _targetLook.copy(desiredTargetRef.current);

    camera.position.x = THREE.MathUtils.damp(camera.position.x, _targetPos.x, 6.5, dt);
    camera.position.y = THREE.MathUtils.damp(camera.position.y, _targetPos.y, 6.5, dt);
    camera.position.z = THREE.MathUtils.damp(camera.position.z, _targetPos.z, 6.5, dt);

    controlsRef.current.target.x = THREE.MathUtils.damp(controlsRef.current.target.x, _targetLook.x, 6.5, dt);
    controlsRef.current.target.y = THREE.MathUtils.damp(controlsRef.current.target.y, _targetLook.y, 6.5, dt);
    controlsRef.current.target.z = THREE.MathUtils.damp(controlsRef.current.target.z, _targetLook.z, 6.5, dt);
    controlsRef.current.update();

    if (
      camera.position.distanceToSquared(_targetPos) < 0.002 &&
      controlsRef.current.target.distanceToSquared(_targetLook) < 0.002
    ) {
      isAnimatingRef.current = false;
    } else {
      invalidate();
    }
  });

  return (
    <OrbitControls
      ref={controlsRef}
      makeDefault
      enableDamping={!isSoftwareGl}
      dampingFactor={0.07}
      minDistance={1.5}
      maxDistance={28}
      maxPolarAngle={Math.PI * 0.495}
      onChange={() => invalidate()}
      onStart={() => {
        isAnimatingRef.current = false;
      }}
    />
  );
}

function AnchorOverlayMarkers({ isAz }: { isAz: boolean }) {
  const anchors = useMemo(() => getAllTavernAnchors(), []);

  return (
    <group name="TavernAnchorMarkers">
      {anchors.map((anchor) => (
        <group key={anchor.id} position={[anchor.position[0], anchor.position[1], anchor.position[2]]}>
          <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.03, 0]}>
            <ringGeometry args={[0.28, 0.42, 24]} />
            <meshBasicMaterial color={anchor.color} side={THREE.DoubleSide} />
          </mesh>
          <mesh position={[0, 0.42, 0]}>
            <cylinderGeometry args={[0.025, 0.025, 0.8, 8]} />
            <meshBasicMaterial color={anchor.color} />
          </mesh>
          <Html position={[0, 0.95, 0]} center distanceFactor={11} zIndexRange={[10, 0]}>
            <div className="tavern-anchor-chip" style={{ borderColor: anchor.color }}>
              {isAz ? anchor.labelAz : anchor.labelEn}
            </div>
          </Html>
        </group>
      ))}
    </group>
  );
}

function SceneInvalidator({ deps }: { deps: unknown[] }) {
  const invalidate = useThree((s) => s.invalidate);
  useEffect(() => {
    invalidate();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, invalidate]);
  return null;
}

export function TavernShellPreviewView() {
  const language = useLandingStore((s) => s.language);
  const setLanguage = useLandingStore((s) => s.setLanguage);
  const setActiveView = useLandingStore((s) => s.setActiveView);
  const isAz = language === 'az';

  const [style, setStyle] = useState<TavernStyle>('stylized');
  const [presetId, setPresetId] = useState<TavernCameraPreset['id']>('entrance');
  const [transitionToken, setTransitionToken] = useState(0);
  const [hideRoof, setHideRoof] = useState(false);
  const [hideUpperFloor, setHideUpperFloor] = useState(false);
  const [hideFrontWall, setHideFrontWall] = useState(false);
  const [showAnchors, setShowAnchors] = useState(false);
  const [showGlbProps, setShowGlbProps] = useState(true);
  const [glbLoadedStats, setGlbLoadedStats] = useState<{ loaded: number; total: number }>({
    loaded: 0,
    total: 13,
  });
  const [dockCollapsed, setDockCollapsed] = useState(false);

  const isSoftwareGl = useMemo(() => detectSoftwareWebGL(), []);
  const activePreset = useMemo(
    () => TAVERN_CAMERA_PRESETS.find((p) => p.id === presetId) ?? TAVERN_CAMERA_PRESETS[0],
    [presetId],
  );

  const handlePresetClick = (preset: TavernCameraPreset) => {
    setPresetId(preset.id);
    setTransitionToken((n) => n + 1);
    if (preset.recommendCutaway) {
      if (typeof preset.recommendCutaway.hideRoof === 'boolean') {
        setHideRoof(preset.recommendCutaway.hideRoof);
      }
      if (typeof preset.recommendCutaway.hideFrontWall === 'boolean') {
        setHideFrontWall(preset.recommendCutaway.hideFrontWall);
      }
    } else if (preset.id === 'entrance') {
      setHideRoof(false);
      setHideUpperFloor(false);
      setHideFrontWall(false);
    }
  };

  return (
    <div
      className="tavern-preview-root"
      data-testid="tavern-shell-preview"
      data-style={style}
      data-preset={presetId}
    >
      {/* Full-viewport 3D Stage */}
      <div className="tavern-preview-canvas-wrap">
        <Canvas
          frameloop="demand"
          shadows={!isSoftwareGl}
          dpr={isSoftwareGl ? 1 : [1, 1.8]}
          gl={{
            antialias: !isSoftwareGl,
            powerPreference: 'high-performance',
            toneMapping: THREE.ACESFilmicToneMapping,
            toneMappingExposure: 1.08,
          }}
          camera={{ position: [-0.35, 2.35, 6.72], fov: 62, near: 0.1, far: 80 }}
        >
          {/* Warm bright sky visible through the left sunlit window cutouts */}
          <color attach="background" args={[style === 'stylized' ? '#ead6ae' : '#d8e1eb']} />
          <fog attach="fog" args={[style === 'stylized' ? '#3d2a1c' : '#2a241e', 20, 46]} />

          <StudioEnvironment style={style} />
          <SceneInvalidator deps={[style, hideRoof, hideUpperFloor, hideFrontWall, showAnchors, showGlbProps]} />

          {/* Warm sunlit key light streaming through the left windows */}
          <hemisphereLight
            args={[
              style === 'stylized' ? '#ffebbf' : '#d6e3f5',
              style === 'stylized' ? '#4a2e1a' : '#2f241b',
              style === 'stylized' ? 0.72 : 0.64,
            ]}
          />
          <directionalLight
            position={[-16, 11, 2.5]}
            intensity={style === 'stylized' ? 2.1 : 2.3}
            color={style === 'stylized' ? '#ffda96' : '#ffeacc'}
            castShadow={!isSoftwareGl}
            shadow-mapSize-width={1024}
            shadow-mapSize-height={1024}
            shadow-camera-left={-12}
            shadow-camera-right={12}
            shadow-camera-top={12}
            shadow-camera-bottom={-12}
            shadow-camera-near={1}
            shadow-camera-far={38}
            shadow-bias={-0.0005}
            shadow-normalBias={0.02}
          />
          {/* Balanced warm interior bounce */}
          <pointLight position={[0, 3.1, 0.5]} intensity={6.5} distance={18} decay={2} color="#ffd08e" />
          <pointLight position={[4.5, 5.5, -4.5]} intensity={5.2} distance={14} decay={2} color="#ffdcad" />

          <CameraController
            preset={activePreset}
            transitionToken={transitionToken}
            isSoftwareGl={isSoftwareGl}
          />

          {style === 'stylized' ? (
            <TavernShellStylized
              hideRoof={hideRoof}
              hideUpperFloor={hideUpperFloor}
              hideFrontWall={hideFrontWall}
              receiveShadow={!isSoftwareGl}
            />
          ) : (
            <TavernShellStonePBR
              hideRoof={hideRoof}
              hideUpperFloor={hideUpperFloor}
              hideFrontWall={hideFrontWall}
              receiveShadow={!isSoftwareGl}
            />
          )}

          {showGlbProps && (
            <TavernGlbPropsLayer
              hideUpperFloor={hideUpperFloor}
              onLoadedCountChange={(loaded, total) => setGlbLoadedStats({ loaded, total })}
            />
          )}

          {showAnchors && <AnchorOverlayMarkers isAz={isAz} />}
        </Canvas>
      </div>

      {/* Minimal Top-Left Bar (Leaves 100% of Center Viewport Clear) */}
      <header className="tavern-preview-topbar">
        <button
          type="button"
          className="tavern-back-btn"
          onClick={() => setActiveView('landing')}
        >
          <ArrowLeft size={15} />
          <span>{isAz ? 'Geri' : 'Back'}</span>
        </button>

        <div className="tavern-preview-title">
          <strong>{isAz ? '3D Taverna Gövdəsi (Boş Plan)' : '3D Tavern Shell (Empty Layout)'}</strong>
          <span>
            {style === 'stylized'
              ? isAz
                ? 'Tema 1: Stilize İsti Palıd'
                : 'Theme 1: Stylized Warm Timber'
              : isAz
                ? 'Tema 2: Daş & Ağır Palıd PBR'
                : 'Theme 2: Cobblestone & Heavy Oak PBR'}
          </span>
        </div>

        <button
          type="button"
          className="tavern-dock-btn"
          onClick={() => setActiveView('building-studio')}
        >
          <Hammer size={13} />
          <span>{isAz ? 'Ev Qurucu' : 'House Builder'}</span>
        </button>

        <button
          type="button"
          className={`tavern-dock-btn ${showGlbProps ? 'is-active' : ''}`}
          onClick={() => setShowGlbProps((v) => !v)}
          title={
            isAz
              ? 'public/models/ qovluğundakı Meshy .GLB mebellərini göstər/gizlət'
              : 'Toggle Meshy .GLB props loaded from public/models/'
          }
        >
          <span>{`GLB ${glbLoadedStats.loaded}/${glbLoadedStats.total}`}</span>
        </button>

        <button
          type="button"
          className="tavern-lang-toggle"
          onClick={() => setLanguage(isAz ? 'en' : 'az')}
          aria-label="Toggle language"
        >
          <Globe size={14} />
          <span>{isAz ? 'EN' : 'AZ'}</span>
        </button>
      </header>

      {/* Collapsible Unified Bottom Control Dock */}
      <div className={`tavern-dock-shell ${dockCollapsed ? 'is-collapsed' : ''}`}>
        <button
          type="button"
          className="tavern-dock-collapse-btn"
          onClick={() => setDockCollapsed((c) => !c)}
          aria-expanded={!dockCollapsed}
        >
          {dockCollapsed ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
          <span>
            {dockCollapsed
              ? isAz
                ? 'İdarəetməni Aç'
                : 'Show Controls'
              : isAz
                ? 'İdarəetməni Gizlət'
                : 'Hide Controls'}
          </span>
        </button>

        <div className="tavern-dock-bar" role="region" aria-label="Tavern 3D Controls">
          {/* Theme Switcher */}
          <div className="tavern-dock-group">
            <span className="tavern-dock-label">
              <Palette size={13} />
              <span>{isAz ? 'Tema' : 'Theme'}</span>
            </span>
            <div className="tavern-dock-btns">
              <button
                type="button"
                className={`tavern-dock-btn ${style === 'stylized' ? 'is-active' : ''}`}
                onClick={() => setStyle('stylized')}
              >
                {isAz ? 'Stilize Palıd' : 'Stylized Oak'}
              </button>
              <button
                type="button"
                className={`tavern-dock-btn ${style === 'stone' ? 'is-active' : ''}`}
                onClick={() => setStyle('stone')}
              >
                {isAz ? 'Daş & Ağır Palıd' : 'Stone PBR'}
              </button>
            </div>
          </div>

          <div className="tavern-dock-divider" />

          {/* Camera Presets */}
          <div className="tavern-dock-group">
            <span className="tavern-dock-label">
              <Camera size={13} />
              <span>{isAz ? 'Baxış' : 'Camera'}</span>
            </span>
            <div className="tavern-dock-btns">
              {TAVERN_CAMERA_PRESETS.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  className={`tavern-dock-btn ${presetId === preset.id ? 'is-active' : ''}`}
                  onClick={() => handlePresetClick(preset)}
                >
                  {isAz ? preset.labelAz : preset.labelEn}
                </button>
              ))}
            </div>
          </div>

          <div className="tavern-dock-divider" />

          {/* Cutaway & Anchor Toggles */}
          <div className="tavern-dock-group">
            <span className="tavern-dock-label">
              <Layers size={13} />
              <span>{isAz ? 'Kəsim' : 'Cutaway'}</span>
            </span>
            <div className="tavern-dock-btns">
              <button
                type="button"
                className={`tavern-dock-btn ${hideRoof ? 'is-toggled' : ''}`}
                onClick={() => setHideRoof((v) => !v)}
              >
                {hideRoof ? <EyeOff size={13} /> : <Eye size={13} />}
                <span>{isAz ? 'Dam' : 'Roof'}</span>
              </button>
              <button
                type="button"
                className={`tavern-dock-btn ${hideUpperFloor ? 'is-toggled' : ''}`}
                onClick={() => setHideUpperFloor((v) => !v)}
              >
                {hideUpperFloor ? <EyeOff size={13} /> : <Eye size={13} />}
                <span>{isAz ? '2-ci Mərtəbə' : '2F Floor'}</span>
              </button>
              <button
                type="button"
                className={`tavern-dock-btn ${hideFrontWall ? 'is-toggled' : ''}`}
                onClick={() => setHideFrontWall((v) => !v)}
              >
                {hideFrontWall ? <EyeOff size={13} /> : <Eye size={13} />}
                <span>{isAz ? 'Ön Divar' : 'Front Wall'}</span>
              </button>
              <button
                type="button"
                className={`tavern-dock-btn ${showAnchors ? 'is-active' : ''}`}
                onClick={() => setShowAnchors((v) => !v)}
              >
                <MapPin size={13} />
                <span>{isAz ? 'Nöqtələr' : 'Anchors'}</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
