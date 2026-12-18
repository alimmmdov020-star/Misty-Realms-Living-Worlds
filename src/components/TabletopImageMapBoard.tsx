import React, { useMemo, useRef, useState } from 'react';
import {
  Dices,
  Eraser,
  Eye,
  EyeOff,
  ImagePlus,
  Map as MapIcon,
  MapPin,
  PanelLeftClose,
  Pencil,
  Radio,
  Trash2,
  Undo2,
  X,
} from 'lucide-react';
import { useLandingStore } from '../store/useLandingStore';
import { useGameEngineStore } from '../store/useGameEngineStore';
import { useTableMapBoardStore } from '../store/useTableMapBoardStore';
import {
  MAP_DRAW_COLORS,
  MAP_PIN_META,
  MapPinKind,
  MapStrokePoint,
  appendStrokePoint,
  findNearestPinId,
  strokeToSvgPoints,
} from '../engine/tableMapBoardLogic';

const PIN_KINDS: MapPinKind[] = ['pin', 'hero', 'enemy', 'loot', 'trap'];

function createParchmentFallbackDataUrl(kind: 'parchment' | 'tactical' | 'none'): string {
  if (typeof document === 'undefined') return '';
  const canvas = document.createElement('canvas');
  canvas.width = 960;
  canvas.height = 600;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  const grad = ctx.createRadialGradient(480, 300, 60, 480, 300, 560);
  grad.addColorStop(0, kind === 'tactical' ? '#cbb896' : '#e4cfa3');
  grad.addColorStop(1, kind === 'tactical' ? '#8c7758' : '#b29161');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 960, 600);

  if (kind === 'tactical') {
    ctx.strokeStyle = 'rgba(42, 30, 18, 0.28)';
    ctx.lineWidth = 1;
    for (let x = 0; x <= 960; x += 48) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, 600);
      ctx.stroke();
    }
    for (let y = 0; y <= 600; y += 48) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(960, y);
      ctx.stroke();
    }
  } else {
    ctx.strokeStyle = 'rgba(72, 46, 22, 0.35)';
    ctx.lineWidth = 4;
    ctx.strokeRect(20, 20, 920, 560);
    ctx.beginPath();
    ctx.moveTo(120, 480);
    ctx.bezierCurveTo(320, 340, 560, 360, 820, 150);
    ctx.stroke();
  }
  return canvas.toDataURL('image/png');
}

export function TabletopImageMapBoard() {
  const language = useLandingStore((s) => s.language);
  const isAz = language === 'az';

  const activeMap = useGameEngineStore((s) => s.activeMap);
  const customMaps = useGameEngineStore((s) => s.customMaps);
  const activeRoleView = useGameEngineStore((s) => s.activeRoleView);
  const fogOfWarEnabled = useGameEngineStore((s) => s.fogOfWarEnabled);
  const placeMapOnTable = useGameEngineStore((s) => s.placeMapOnTable);
  const uploadCustomMapImage = useGameEngineStore((s) => s.uploadCustomMapImage);
  const toggleFogOfWar = useGameEngineStore((s) => s.toggleFogOfWar);
  const setSeatTilt = useGameEngineStore((s) => s.setSeatTilt);

  const isBoardOpen = useTableMapBoardStore((s) => s.isBoardOpen);
  const setBoardOpen = useTableMapBoardStore((s) => s.setBoardOpen);
  const tuckMapForDiceRoll = useTableMapBoardStore((s) => s.tuckMapForDiceRoll);
  const activeTool = useTableMapBoardStore((s) => s.activeTool);
  const setActiveTool = useTableMapBoardStore((s) => s.setActiveTool);
  const selectedPinKind = useTableMapBoardStore((s) => s.selectedPinKind);
  const setSelectedPinKind = useTableMapBoardStore((s) => s.setSelectedPinKind);
  const pinDraftLabel = useTableMapBoardStore((s) => s.pinDraftLabel);
  const setPinDraftLabel = useTableMapBoardStore((s) => s.setPinDraftLabel);
  const drawColor = useTableMapBoardStore((s) => s.drawColor);
  const setDrawColor = useTableMapBoardStore((s) => s.setDrawColor);
  const pins = useTableMapBoardStore((s) => s.pins);
  const strokes = useTableMapBoardStore((s) => s.strokes);
  const history = useTableMapBoardStore((s) => s.history);
  const ping = useTableMapBoardStore((s) => s.ping);
  const addPin = useTableMapBoardStore((s) => s.addPin);
  const removePin = useTableMapBoardStore((s) => s.removePin);
  const addStroke = useTableMapBoardStore((s) => s.addStroke);
  const triggerPing = useTableMapBoardStore((s) => s.triggerPing);
  const undoLastAnnotation = useTableMapBoardStore((s) => s.undoLastAnnotation);
  const clearAnnotations = useTableMapBoardStore((s) => s.clearAnnotations);

  const stageRef = useRef<HTMLDivElement | null>(null);
  const [draftStroke, setDraftStroke] = useState<MapStrokePoint[] | null>(null);

  const fallbackImg = useMemo(() => {
    if (activeMap.imageUrl) return activeMap.imageUrl;
    if (activeMap.kind === 'tactical') return createParchmentFallbackDataUrl('tactical');
    return createParchmentFallbackDataUrl('parchment');
  }, [activeMap.imageUrl, activeMap.kind]);

  if (!isBoardOpen) return null;

  const getNormalizedCoords = (e: React.PointerEvent<HTMLDivElement>): { x: number; y: number } | null => {
    const rect = stageRef.current?.getBoundingClientRect();
    if (!rect || rect.width <= 0 || rect.height <= 0) return null;
    return {
      x: Math.max(0.01, Math.min(0.99, (e.clientX - rect.left) / rect.width)),
      y: Math.max(0.01, Math.min(0.99, (e.clientY - rect.top) / rect.height)),
    };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    const pt = getNormalizedCoords(e);
    if (!pt) return;

    if (activeTool === 'pin') {
      addPin(pt.x, pt.y);
      return;
    }
    if (activeTool === 'ping') {
      triggerPing(pt.x, pt.y);
      return;
    }
    if (activeTool === 'erase') {
      const hit = findNearestPinId(pins, pt.x, pt.y);
      if (hit) removePin(hit);
      return;
    }
    if (activeTool === 'draw') {
      e.currentTarget.setPointerCapture(e.pointerId);
      setDraftStroke([pt]);
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (activeTool !== 'draw' || !draftStroke) return;
    const pt = getNormalizedCoords(e);
    if (!pt) return;
    setDraftStroke((prev) => (prev ? appendStrokePoint(prev, pt) : null));
  };

  const finishStroke = () => {
    if (draftStroke && draftStroke.length >= 2) {
      addStroke(draftStroke);
    }
    setDraftStroke(null);
  };

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const cleanName = file.name.replace(/\.[^.]+$/, '');
    const reader = new FileReader();
    reader.onload = () => {
      const url = typeof reader.result === 'string' ? reader.result : URL.createObjectURL(file);
      uploadCustomMapImage(cleanName, url, language);
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleTuckForDice = () => {
    tuckMapForDiceRoll();
    setSeatTilt('table-map');
  };

  return (
    <div
      data-testid="tabletop-map-board-modal"
      style={{
        position: 'fixed',
        top: 62,
        left: '50%',
        transform: 'translateX(-50%)',
        zIndex: 36,
        width: 'min(920px, calc(100vw - 36px))',
        maxHeight: 'calc(100vh - 156px)',
        display: 'flex',
        flexDirection: 'column',
        borderRadius: 14,
        border: '1px solid rgba(212, 168, 75, 0.45)',
        background: '#16110d',
        color: '#f5ead6',
        boxShadow: '0 20px 56px rgba(0, 0, 0, 0.72)',
        overflow: 'hidden',
      }}
    >
      {/* Top Bar */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 10,
          padding: '10px 14px',
          borderBottom: '1px solid rgba(212, 168, 75, 0.22)',
          background: '#1f1711',
          flexWrap: 'wrap',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <MapIcon size={16} color="#f59e0b" />
          <strong style={{ fontSize: 13.5, letterSpacing: '0.02em' }}>
            {activeMap.kind === 'none'
              ? isAz
                ? 'DM 2D Masa Xəritəsi'
                : 'DM 2D Table Map'
              : activeMap.name[language]}
          </strong>

          <select
            aria-label={isAz ? 'Hazır xəritə seç' : 'Choose map preset'}
            value={activeMap.id}
            onChange={(e) => {
              const found = customMaps.find((m) => m.id === e.target.value);
              if (found) placeMapOnTable(found, language);
            }}
            style={{
              background: '#120d0a',
              color: '#f5ead6',
              border: '1px solid rgba(212, 168, 75, 0.3)',
              borderRadius: 8,
              padding: '4px 8px',
              fontSize: 12,
            }}
          >
            {customMaps
              .filter((m) => m.kind !== 'none')
              .map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name[language]}
                </option>
              ))}
          </select>

          <label
            data-testid="map-board-upload-label"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              padding: '5px 10px',
              borderRadius: 8,
              border: '1px solid rgba(245, 158, 11, 0.5)',
              background: '#2c1f12',
              color: '#fcd34d',
              fontSize: 12,
              fontWeight: 600,
              cursor: 'pointer',
            }}
          >
            <ImagePlus size={13} />
            <span>{isAz ? 'Şəkil Xəritə Yüklə' : 'Upload Map Image'}</span>
            <input
              type="file"
              accept="image/*"
              hidden
              data-testid="map-board-file-input"
              onChange={handleImageUpload}
            />
          </label>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          <button
            type="button"
            onClick={toggleFogOfWar}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 5,
              padding: '5px 9px',
              borderRadius: 8,
              border: '1px solid rgba(212, 168, 75, 0.3)',
              background: fogOfWarEnabled ? '#1e293b' : '#120d0a',
              color: fogOfWarEnabled ? '#7dd3fc' : '#d6c7b2',
              fontSize: 12,
              cursor: 'pointer',
            }}
          >
            {fogOfWarEnabled ? <EyeOff size={13} /> : <Eye size={13} />}
            <span>{isAz ? 'Duman' : 'Fog'}</span>
          </button>

          <button
            type="button"
            data-testid="map-tuck-for-dice-btn"
            onClick={handleTuckForDice}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              padding: '6px 11px',
              borderRadius: 8,
              border: '1px solid rgba(245, 158, 11, 0.7)',
              background: '#b45309',
              color: '#fffbeb',
              fontSize: 12,
              fontWeight: 700,
              cursor: 'pointer',
            }}
          >
            <PanelLeftClose size={13} />
            <Dices size={13} />
            <span>{isAz ? 'Qırağa Çək & Zər At' : 'Tuck Aside & Roll Dice'}</span>
          </button>

          <button
            type="button"
            aria-label={isAz ? 'Xəritəni bağla' : 'Close map board'}
            data-testid="map-board-close-btn"
            onClick={() => setBoardOpen(false)}
            style={{
              width: 30,
              height: 30,
              display: 'grid',
              placeItems: 'center',
              borderRadius: 8,
              border: '1px solid rgba(255,255,255,0.16)',
              background: '#120d0a',
              color: '#e5d7c1',
              cursor: 'pointer',
            }}
          >
            <X size={15} />
          </button>
        </div>
      </div>

      {/* Annotation Tool Strip */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 10,
          padding: '8px 14px',
          borderBottom: '1px solid rgba(212, 168, 75, 0.16)',
          background: '#19130e',
          flexWrap: 'wrap',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
          <button
            type="button"
            data-testid="map-tool-pin"
            onClick={() => setActiveTool('pin')}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 5,
              padding: '5px 9px',
              borderRadius: 7,
              border: activeTool === 'pin' ? '1px solid #f59e0b' : '1px solid rgba(255,255,255,0.12)',
              background: activeTool === 'pin' ? '#3b2712' : '#120d0a',
              color: activeTool === 'pin' ? '#fde68a' : '#d6c7b2',
              fontSize: 12,
              fontWeight: 600,
              cursor: 'pointer',
            }}
          >
            <MapPin size={13} />
            <span>{isAz ? 'İşarə' : 'Pin'}</span>
          </button>

          <button
            type="button"
            data-testid="map-tool-draw"
            onClick={() => setActiveTool('draw')}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 5,
              padding: '5px 9px',
              borderRadius: 7,
              border: activeTool === 'draw' ? '1px solid #f59e0b' : '1px solid rgba(255,255,255,0.12)',
              background: activeTool === 'draw' ? '#3b2712' : '#120d0a',
              color: activeTool === 'draw' ? '#fde68a' : '#d6c7b2',
              fontSize: 12,
              fontWeight: 600,
              cursor: 'pointer',
            }}
          >
            <Pencil size={13} />
            <span>{isAz ? 'Çək' : 'Draw'}</span>
          </button>

          <button
            type="button"
            data-testid="map-tool-ping"
            onClick={() => setActiveTool('ping')}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 5,
              padding: '5px 9px',
              borderRadius: 7,
              border: activeTool === 'ping' ? '1px solid #f59e0b' : '1px solid rgba(255,255,255,0.12)',
              background: activeTool === 'ping' ? '#3b2712' : '#120d0a',
              color: activeTool === 'ping' ? '#fde68a' : '#d6c7b2',
              fontSize: 12,
              fontWeight: 600,
              cursor: 'pointer',
            }}
          >
            <Radio size={13} />
            <span>{isAz ? 'Siqnal' : 'Ping'}</span>
          </button>

          <button
            type="button"
            data-testid="map-tool-erase"
            onClick={() => setActiveTool('erase')}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 5,
              padding: '5px 9px',
              borderRadius: 7,
              border: activeTool === 'erase' ? '1px solid #ef4444' : '1px solid rgba(255,255,255,0.12)',
              background: activeTool === 'erase' ? '#3b1515' : '#120d0a',
              color: activeTool === 'erase' ? '#fca5a5' : '#d6c7b2',
              fontSize: 12,
              fontWeight: 600,
              cursor: 'pointer',
            }}
          >
            <Eraser size={13} />
            <span>{isAz ? 'Sil' : 'Erase'}</span>
          </button>

          {activeTool === 'pin' && (
            <>
              <span style={{ width: 1, height: 18, background: 'rgba(255,255,255,0.14)', margin: '0 2px' }} />
              {PIN_KINDS.map((kind) => {
                const meta = MAP_PIN_META[kind];
                const active = selectedPinKind === kind;
                return (
                  <button
                    key={kind}
                    type="button"
                    onClick={() => setSelectedPinKind(kind)}
                    title={isAz ? meta.labelAz : meta.labelEn}
                    style={{
                      padding: '4px 8px',
                      borderRadius: 7,
                      border: active ? `1px solid ${meta.color}` : '1px solid rgba(255,255,255,0.1)',
                      background: active ? '#281d13' : '#120d0a',
                      color: '#f5ead6',
                      fontSize: 12,
                      cursor: 'pointer',
                    }}
                  >
                    {meta.icon} {isAz ? meta.labelAz : meta.labelEn}
                  </button>
                );
              })}
              <input
                type="text"
                value={pinDraftLabel}
                onChange={(e) => setPinDraftLabel(e.target.value)}
                placeholder={isAz ? 'İşarə adı...' : 'Pin label...'}
                maxLength={28}
                style={{
                  width: 128,
                  padding: '4px 8px',
                  borderRadius: 7,
                  border: '1px solid rgba(212, 168, 75, 0.3)',
                  background: '#120d0a',
                  color: '#f5ead6',
                  fontSize: 12,
                }}
              />
            </>
          )}

          {activeTool === 'draw' && (
            <>
              <span style={{ width: 1, height: 18, background: 'rgba(255,255,255,0.14)', margin: '0 2px' }} />
              {MAP_DRAW_COLORS.map((hex) => (
                <button
                  key={hex}
                  type="button"
                  aria-label={`Color ${hex}`}
                  onClick={() => setDrawColor(hex)}
                  style={{
                    width: 22,
                    height: 22,
                    borderRadius: 999,
                    background: hex,
                    border: drawColor === hex ? '2px solid #ffffff' : '1px solid rgba(0,0,0,0.45)',
                    cursor: 'pointer',
                  }}
                />
              ))}
            </>
          )}
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <button
            type="button"
            onClick={undoLastAnnotation}
            disabled={history.length === 0}
            title={isAz ? 'Son əməliyyatı geri al' : 'Undo last mark'}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 4,
              padding: '5px 8px',
              borderRadius: 7,
              border: '1px solid rgba(255,255,255,0.12)',
              background: '#120d0a',
              color: history.length === 0 ? '#6b6257' : '#e5d7c1',
              fontSize: 12,
              cursor: history.length === 0 ? 'not-allowed' : 'pointer',
            }}
          >
            <Undo2 size={13} />
            <span>{isAz ? 'Geri' : 'Undo'}</span>
          </button>

          <button
            type="button"
            onClick={clearAnnotations}
            disabled={pins.length === 0 && strokes.length === 0}
            title={isAz ? 'Bütün işarələri təmizlə' : 'Clear all marks'}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 4,
              padding: '5px 8px',
              borderRadius: 7,
              border: '1px solid rgba(239, 68, 68, 0.35)',
              background: '#221212',
              color: pins.length === 0 && strokes.length === 0 ? '#6b5353' : '#fca5a5',
              fontSize: 12,
              cursor: pins.length === 0 && strokes.length === 0 ? 'not-allowed' : 'pointer',
            }}
          >
            <Trash2 size={13} />
            <span>{isAz ? 'Təmizlə' : 'Clear'}</span>
          </button>
        </div>
      </div>

      {/* 2D Interactive Map Image Canvas */}
      <div
        style={{
          position: 'relative',
          flex: 1,
          minHeight: 340,
          background: '#0f0b08',
          display: 'grid',
          placeItems: 'center',
          padding: 12,
          overflow: 'hidden',
        }}
      >
        <div
          ref={stageRef}
          data-testid="tabletop-2d-map-surface"
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={finishStroke}
          onPointerCancel={finishStroke}
          style={{
            position: 'relative',
            width: '100%',
            maxWidth: 860,
            aspectRatio: '16 / 10',
            borderRadius: 10,
            overflow: 'hidden',
            border: '2px solid rgba(212, 168, 75, 0.4)',
            cursor:
              activeTool === 'draw'
                ? 'crosshair'
                : activeTool === 'erase'
                  ? 'not-allowed'
                  : 'pointer',
            userSelect: 'none',
            touchAction: 'none',
          }}
        >
          <img
            src={fallbackImg}
            alt={activeMap.name[language]}
            draggable={false}
            style={{
              width: '100%',
              height: '100%',
              objectFit: 'cover',
              display: 'block',
              pointerEvents: 'none',
            }}
          />

          {/* Optional Fog-of-War Veil */}
          {fogOfWarEnabled && (
            <div
              style={{
                position: 'absolute',
                inset: 0,
                background:
                  activeRoleView === 'dm'
                    ? 'rgba(12, 16, 28, 0.32)'
                    : 'rgba(10, 12, 22, 0.72)',
                pointerEvents: 'none',
              }}
            />
          )}

          {/* Freehand Drawing SVG Layer */}
          <svg
            viewBox="0 0 1000 1000"
            preserveAspectRatio="none"
            style={{
              position: 'absolute',
              inset: 0,
              width: '100%',
              height: '100%',
              pointerEvents: 'none',
            }}
          >
            {strokes.map((st) => (
              <polyline
                key={st.id}
                points={strokeToSvgPoints(st.points)}
                fill="none"
                stroke={st.color}
                strokeWidth={st.width}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            ))}
            {draftStroke && draftStroke.length >= 2 && (
              <polyline
                points={strokeToSvgPoints(draftStroke)}
                fill="none"
                stroke={drawColor}
                strokeWidth={4}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            )}
          </svg>

          {/* Ping Ripple */}
          {ping && (
            <div
              key={ping.nonce}
              style={{
                position: 'absolute',
                left: `${ping.x * 100}%`,
                top: `${ping.y * 100}%`,
                width: 44,
                height: 44,
                transform: 'translate(-50%, -50%)',
                borderRadius: 999,
                border: '3px solid #fbbf24',
                boxShadow: '0 0 18px rgba(251, 191, 36, 0.85)',
                pointerEvents: 'none',
              }}
            />
          )}

          {/* Placed Map Pins */}
          {pins.map((pin) => {
            const meta = MAP_PIN_META[pin.kind];
            return (
              <div
                key={pin.id}
                data-testid={`map-pin-${pin.id}`}
                onClick={(e) => {
                  if (activeTool === 'erase') {
                    e.stopPropagation();
                    removePin(pin.id);
                  }
                }}
                onContextMenu={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  removePin(pin.id);
                }}
                style={{
                  position: 'absolute',
                  left: `${pin.x * 100}%`,
                  top: `${pin.y * 100}%`,
                  transform: 'translate(-50%, -85%)',
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  gap: 2,
                  pointerEvents: activeTool === 'draw' ? 'none' : 'auto',
                }}
              >
                <div
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    gap: 4,
                    padding: '3px 7px',
                    borderRadius: 8,
                    background: '#16110d',
                    border: `1.5px solid ${pin.color}`,
                    color: '#fff7e6',
                    fontSize: 11,
                    fontWeight: 700,
                    whiteSpace: 'nowrap',
                    boxShadow: '0 4px 12px rgba(0,0,0,0.6)',
                  }}
                >
                  <span>{meta.icon}</span>
                  <span>{pin.label}</span>
                  <button
                    type="button"
                    aria-label={`Remove ${pin.label}`}
                    onClick={(e) => {
                      e.stopPropagation();
                      removePin(pin.id);
                    }}
                    style={{
                      marginLeft: 2,
                      padding: 0,
                      border: 'none',
                      background: 'transparent',
                      color: '#fda4af',
                      cursor: 'pointer',
                      lineHeight: 1,
                    }}
                  >
                    ×
                  </button>
                </div>
                <span
                  style={{
                    width: 8,
                    height: 8,
                    borderRadius: 999,
                    background: pin.color,
                    border: '2px solid #fff7e6',
                  }}
                />
              </div>
            );
          })}
        </div>
      </div>

      {/* Compact Footer Hint */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '6px 14px',
          background: '#19130e',
          borderTop: '1px solid rgba(212, 168, 75, 0.16)',
          fontSize: 11.5,
          color: '#b8a892',
        }}
      >
        <span>
          {isAz
            ? 'Xəritəyə kliklə işarə qoy · Sağ kliklə sil · "Qırağa Çək & Zər At" ilə masanı zər üçün aç'
            : 'Click map to place markers · Right-click pin to delete · Tuck aside to roll 3D dice on the table'}
        </span>
        <span>
          {pins.length} {isAz ? 'işarə' : 'pins'} · {strokes.length} {isAz ? 'xətt' : 'strokes'}
        </span>
      </div>
    </div>
  );
}
