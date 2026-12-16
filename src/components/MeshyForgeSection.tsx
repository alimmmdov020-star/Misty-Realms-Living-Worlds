import React, { Suspense, useEffect, useRef, useState } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls } from '@react-three/drei';
import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { Box, Image as ImageIcon, Rotate3d, Sparkles, Upload } from 'lucide-react';
import { useLandingStore } from '../store/useLandingStore';

type AssetId = 'moonbow' | 'assassin' | 'lantern';

interface ForgeAsset {
  id: AssetId;
  glbPath: string;
  artUrl: string;
  title: { en: string; az: string };
  badge: { en: string; az: string };
  specs: { en: string; az: string };
}

const FORGE_ASSETS: ForgeAsset[] = [
  {
    id: 'moonbow',
    glbPath: './models/meshy_runic_moonbow.glb',
    artUrl: './art/runic_moonbow.jpg',
    title: { en: 'Runic Moonbow of Echoes', az: 'Əks-Səda Runa Kamanı' },
    badge: { en: 'Weapon Card → 3D Equippable Asset', az: 'Silah Kartı → Geyinilən 3D Silah' },
    specs: {
      en: '+38 kg Draw Force · Weapon Bond III · Manifests in Modes 02 & 03',
      az: '+38 kq Dartma Gücü · Silah Bağı III · 2-ci və 3-cü Rejimdə Canlanır',
    },
  },
  {
    id: 'assassin',
    glbPath: './models/meshy_shadow_assassin.glb',
    artUrl: './art/shadow_assassin.jpg',
    title: { en: 'Roadside Shadow Assassin', az: 'Yol Kənarı Kölgə Sui-qəsdçisi' },
    badge: { en: 'Encounter Card → Live 3D DM Summon', az: 'Hadisə Kartı → Canlı 3D DM Summon' },
    specs: {
      en: 'Stealth +6 · Night-Road Ambush Unit · Auto-Rigged GLB',
      az: 'Gizlilik +6 · Gecə Yolu Pusqu Vahidi · Hərəkətli GLB',
    },
  },
  {
    id: 'lantern',
    glbPath: './models/meshy_sealed_lantern.glb',
    artUrl: './art/sealed_lantern.jpg',
    title: { en: 'Grade-1 Sealed Mist Lantern', az: 'Dərəcə-1 Möhürlənmiş Duman Fənəri' },
    badge: { en: 'Sealed Artifact Card → Interactive 3D Relic', az: 'Artefakt Kartı → İnteraktiv 3D Əşya' },
    specs: {
      en: 'Clears 15m Fog-of-War · -8% Sanity/min Unsealed Backlash',
      az: '15m Fog-of-War Açır · Möhür Açıldıqda -8% Ağıl Əks-Təsiri',
    },
  },
];

function SculptedPreviewMesh({ assetId }: { assetId: AssetId }) {
  const groupRef = useRef<THREE.Group>(null);
  useFrame(({ clock }, delta) => {
    if (!groupRef.current) return;
    groupRef.current.rotation.y += delta * 0.65;
    groupRef.current.position.y = Math.sin(clock.getElapsedTime() * 2) * 0.06;
  });

  if (assetId === 'moonbow') {
    return (
      <group ref={groupRef}>
        {/* Curved silver-gold Elven Moonbow */}
        <mesh rotation={[0, 0, Math.PI / 2]}>
          <torusGeometry args={[0.78, 0.048, 12, 36, Math.PI * 1.15]} />
          <meshStandardMaterial color="#eab308" metalness={0.85} roughness={0.22} />
        </mesh>
        <mesh rotation={[0, 0, Math.PI / 2]}>
          <torusGeometry args={[0.72, 0.025, 10, 32, Math.PI * 1.05]} />
          <meshStandardMaterial color="#e2e8f0" metalness={0.9} roughness={0.18} />
        </mesh>
        {/* Glowing arcane bowstring */}
        <mesh position={[0, 0, 0]}>
          <cylinderGeometry args={[0.008, 0.008, 1.52, 8]} />
          <meshBasicMaterial color="#7ef4ff" />
        </mesh>
        {/* Nocked glowing arrow */}
        <mesh rotation={[0, 0, -Math.PI / 2]} position={[0.35, 0, 0]}>
          <cylinderGeometry args={[0.014, 0.014, 1.05, 8]} />
          <meshStandardMaterial color="#fde047" emissive="#f59e0b" emissiveIntensity={0.8} />
        </mesh>
        <mesh rotation={[0, 0, -Math.PI / 2]} position={[0.9, 0, 0]}>
          <coneGeometry args={[0.055, 0.16, 6]} />
          <meshBasicMaterial color="#7ef4ff" />
        </mesh>
      </group>
    );
  }

  if (assetId === 'assassin') {
    return (
      <group ref={groupRef} position={[0, -0.35, 0]}>
        <mesh position={[0, 0.45, 0]} castShadow>
          <coneGeometry args={[0.38, 0.92, 12]} />
          <meshStandardMaterial color="#1e1b4b" roughness={0.68} />
        </mesh>
        <mesh position={[0, 0.98, 0]} castShadow>
          <sphereGeometry args={[0.19, 16, 16]} />
          <meshStandardMaterial color="#111827" roughness={0.6} />
        </mesh>
        <mesh position={[0, 1.12, -0.02]} rotation={[-0.2, 0, 0]}>
          <coneGeometry args={[0.22, 0.32, 12]} />
          <meshStandardMaterial color="#312e81" roughness={0.65} />
        </mesh>
        {/* Glowing Assassin Eyes */}
        <mesh position={[-0.06, 0.99, 0.17]}>
          <sphereGeometry args={[0.024, 8, 8]} />
          <meshBasicMaterial color="#38bdf8" />
        </mesh>
        <mesh position={[0.06, 0.99, 0.17]}>
          <sphereGeometry args={[0.024, 8, 8]} />
          <meshBasicMaterial color="#38bdf8" />
        </mesh>
        {/* Twin Rune Daggers */}
        <mesh position={[-0.36, 0.62, 0.22]} rotation={[0.6, 0, 0.5]}>
          <coneGeometry args={[0.038, 0.36, 4]} />
          <meshStandardMaterial color="#7ef4ff" emissive="#0284c7" emissiveIntensity={0.8} />
        </mesh>
        <mesh position={[0.36, 0.62, 0.22]} rotation={[0.6, 0, -0.5]}>
          <coneGeometry args={[0.038, 0.36, 4]} />
          <meshStandardMaterial color="#7ef4ff" emissive="#0284c7" emissiveIntensity={0.8} />
        </mesh>
      </group>
    );
  }

  // Sealed Mist Lantern
  return (
    <group ref={groupRef}>
      <mesh position={[0, -0.48, 0]}>
        <cylinderGeometry args={[0.28, 0.34, 0.12, 8]} />
        <meshStandardMaterial color="#92400e" metalness={0.78} roughness={0.32} />
      </mesh>
      <mesh position={[0, 0.02, 0]}>
        <cylinderGeometry args={[0.24, 0.22, 0.82, 8]} />
        <meshStandardMaterial
          color="#a855f7"
          emissive="#7e22ce"
          emissiveIntensity={0.75}
          transparent
          opacity={0.78}
          roughness={0.18}
        />
      </mesh>
      <mesh position={[0, 0.02, 0]}>
        <octahedronGeometry args={[0.15, 0]} />
        <meshBasicMaterial color="#7ef4ff" />
      </mesh>
      <mesh position={[0, 0.52, 0]}>
        <coneGeometry args={[0.34, 0.28, 8]} />
        <meshStandardMaterial color="#b45309" metalness={0.8} roughness={0.3} />
      </mesh>
      {/* Golden Sealing Chains */}
      <mesh rotation={[0.5, 0.2, 0]}>
        <torusGeometry args={[0.38, 0.022, 8, 28]} />
        <meshStandardMaterial color="#fde047" emissive="#eab308" emissiveIntensity={0.5} metalness={0.85} />
      </mesh>
      <mesh rotation={[-0.5, -0.3, 0]}>
        <torusGeometry args={[0.38, 0.022, 8, 28]} />
        <meshStandardMaterial color="#fde047" emissive="#eab308" emissiveIntensity={0.5} metalness={0.85} />
      </mesh>
    </group>
  );
}

function CustomUploadedGlb({ url }: { url: string }) {
  const [sceneObj, setSceneObj] = useState<THREE.Group | null>(null);
  const wrapRef = useRef<THREE.Group>(null);

  useEffect(() => {
    const loader = new GLTFLoader();
    loader.load(url, (gltf) => {
      const root = gltf.scene.clone(true);
      const box = new THREE.Box3().setFromObject(root);
      const size = box.getSize(new THREE.Vector3());
      const center = box.getCenter(new THREE.Vector3());
      const maxDim = Math.max(size.x, size.y, size.z) || 1;
      const scale = 1.45 / maxDim;
      root.scale.setScalar(scale);
      root.position.set(-center.x * scale, -center.y * scale, -center.z * scale);
      setSceneObj(root);
    });
  }, [url]);

  useFrame((_, delta) => {
    if (wrapRef.current) wrapRef.current.rotation.y += delta * 0.45;
  });

  if (!sceneObj) return null;
  return (
    <group ref={wrapRef}>
      <primitive object={sceneObj} />
    </group>
  );
}

export function MeshyForgeSection() {
  const language = useLandingStore((s) => s.language);
  const isAz = language === 'az';

  const [selectedAsset, setSelectedAsset] = useState<AssetId>('moonbow');
  const [viewTab, setViewTab] = useState<'art' | 'stage'>('art');
  const [customGlbUrl, setCustomGlbUrl] = useState<string | null>(null);
  const [customGlbName, setCustomGlbName] = useState<string | null>(null);

  const current = FORGE_ASSETS.find((a) => a.id === selectedAsset) ?? FORGE_ASSETS[0];

  const handleGlbUpload = (file: File | undefined) => {
    if (!file) return;
    const url = URL.createObjectURL(file);
    setCustomGlbUrl(url);
    setCustomGlbName(file.name);
    setViewTab('stage');
  };

  return (
    <section id="meshy" className="showcase-section">
      <div className="section-header-row">
        <div>
          <span className="section-eyebrow">
            {isAz ? '03 · MESHY AI KARTDAN-3D-YƏ VƏ XƏRİTƏ QURUCUSU' : '03 · MESHY AI CARD-TO-3D & WORLD PIPELINE'}
          </span>
          <h2 className="section-heading">
            {isAz
              ? 'İstənilən Oyun Kartını Real 3D Silaha, Əşyaya və Canlı Summon Fiquruna Çevir'
              : 'Turn Any Game Card Into a Real 3D Weapon, Relic, or Live Summon'}
          </h2>
          <p className="section-lead">
            {isAz
              ? 'Hər kartın həm öz yüksək keyfiyyətli 2D fantaziya illüstrasiyası var, həm də Meshy Pro ilə çıxarılan .GLB 3D qarşılığı. Öz çıxardığın .GLB faylını aşağıdan yükləyib dərhal canlı 3D səhnədə fırlada bilərsən!'
              : 'Every card carries bespoke 2D dark-fantasy art paired with an interactive 3D WebGL counterpart. Export any .GLB from Meshy Pro and drop it below to orbit and test it live!'}
          </p>
        </div>
      </div>

      <div className="two-col-studio">
        {/* Left: 3 Asset Cards + Custom Meshy .GLB Dropzone */}
        <div className="meshy-left-stack">
          {FORGE_ASSETS.map((item) => {
            const active = !customGlbUrl && item.id === selectedAsset;
            return (
              <button
                key={item.id}
                type="button"
                className={`forge-item-card ${active ? 'is-selected' : ''}`}
                onClick={() => {
                  setCustomGlbUrl(null);
                  setCustomGlbName(null);
                  setSelectedAsset(item.id);
                }}
              >
                <img src={item.artUrl} alt="" className="forge-thumb" />
                <div className="forge-meta">
                  <span className="forge-badge">{item.badge[language]}</span>
                  <strong className="forge-title">{item.title[language]}</strong>
                  <span className="forge-specs">{item.specs[language]}</span>
                  <code className="forge-path">{item.glbPath}</code>
                </div>
              </button>
            );
          })}

          {/* Drag & Drop Local Meshy .GLB Tester */}
          <label
            className={`glb-dropzone ${customGlbUrl ? 'has-file' : ''}`}
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              handleGlbUpload(e.dataTransfer.files?.[0]);
            }}
          >
            <Upload size={18} className="glb-drop-icon" />
            <div>
              <strong>
                {customGlbName
                  ? isAz
                    ? `Yükləndi: ${customGlbName}`
                    : `Loaded: ${customGlbName}`
                  : isAz
                  ? 'Meshy AI .GLB faylını burada canlı test et'
                  : 'Test your Meshy Pro .GLB file live here'}
              </strong>
              <span>
                {isAz
                  ? 'Faylı sürükləyib burax və ya klikləyib seç (.glb / .gltf)'
                  : 'Drag & drop or click to inspect any .glb / .gltf in the 3D Stage'}
              </span>
            </div>
            <input
              type="file"
              accept=".glb,.gltf"
              hidden
              onChange={(e) => handleGlbUpload(e.target.files?.[0])}
            />
          </label>
        </div>

        {/* Right: Dual-Mode Stage [Card -> 3D Art | Interactive 3D Stage] */}
        <div className="forge-stage-panel">
          <div className="forge-stage-topbar">
            <div>
              <strong>{customGlbName ?? current.title[language]}</strong>
              <code>{customGlbName ? `local://${customGlbName}` : current.glbPath}</code>
            </div>

            <div className="segmented-toggle compact">
              <button
                type="button"
                className={`seg-btn ${viewTab === 'art' ? 'is-active' : ''}`}
                onClick={() => setViewTab('art')}
              >
                <ImageIcon size={14} />
                <span>Card → 3D Art</span>
              </button>
              <button
                type="button"
                className={`seg-btn ${viewTab === 'stage' ? 'is-active' : ''}`}
                onClick={() => setViewTab('stage')}
              >
                <Box size={14} />
                <span>Interactive 3D Stage</span>
              </button>
            </div>
          </div>

          <div className="forge-viewport">
            {viewTab === 'art' ? (
              <div className="card-to-3d-art-box">
                <img src={current.artUrl} alt={current.title[language]} className="card-to-3d-img" />
                <div className="art-overlay-caption">
                  <Sparkles size={14} />
                  <span>
                    {isAz
                      ? `${current.title.az} — Yüksək detallı 2D konseptdən Meshy Image-to-3D vasitəsilə birbaşa 3D oyun obyektinə.`
                      : `${current.title.en} — Bespoke 2D concept ready for Meshy Image-to-3D generation & instant tabletop summoning.`}
                  </span>
                </div>
              </div>
            ) : (
              <div className="interactive-3d-box">
                <Canvas camera={{ position: [0, 0.75, 2.75], fov: 42 }}>
                  <color attach="background" args={['#0d0908']} />
                  <ambientLight intensity={0.75} color="#ffe4c4" />
                  <directionalLight position={[3, 4, 3]} intensity={1.6} color="#ffd38a" />
                  <pointLight position={[-2.5, 1.5, 2]} intensity={3} color="#38bdf8" />

                  {/* Rotating Arcane Pedestal Ring */}
                  <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.82, 0]}>
                    <ringGeometry args={[0.72, 0.88, 36]} />
                    <meshBasicMaterial color="#f59e0b" transparent opacity={0.45} />
                  </mesh>

                  <Suspense fallback={null}>
                    {customGlbUrl ? (
                      <CustomUploadedGlb url={customGlbUrl} />
                    ) : (
                      <SculptedPreviewMesh assetId={selectedAsset} />
                    )}
                  </Suspense>

                  <OrbitControls enablePan={false} minDistance={1.6} maxDistance={4.5} />
                </Canvas>
                <div className="orbit-hint-pill">
                  <Rotate3d size={13} />
                  <span>
                    {isAz
                      ? 'Fırlatmaq üçün sürüklə · Yaxınlaşdırmaq üçün scroll et'
                      : 'Drag to orbit · Scroll to zoom · Meshy .GLB ready'}
                  </span>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
