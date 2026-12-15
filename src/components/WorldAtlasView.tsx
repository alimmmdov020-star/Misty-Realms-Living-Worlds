import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  Anchor,
  ArrowLeft,
  Castle,
  Compass,
  Crosshair,
  Crown,
  Download,
  Flame,
  Gem,
  Globe,
  Grid3X3,
  Hammer,
  Home,
  Landmark,
  List,
  Map as MapIcon,
  MapPin,
  MapPinPlus,
  Maximize2,
  Minimize2,
  Mountain,
  RotateCcw,
  Route,
  ScrollText,
  Search,
  Shield,
  Skull,
  Sparkles,
  Tag,
  Trash2,
  Trees,
  Users,
  Waves,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import {
  ATLAS_CATEGORIES,
  AtlasCategoryId,
  CATEGORY_MAP,
  DANGER_LABELS,
  DangerLevel,
  DEFAULT_ATLAS_ROUTES,
  filterAtlasLocations,
  GRID_ROW_LETTERS,
  pctToGridCoord,
  WORLD_MAP_GRID_COLS,
  WORLD_MAP_IMAGE_URL,
  WorldAtlasLocation,
} from '../data/worldAtlasData';
import { useWorldAtlasStore } from '../store/useWorldAtlasStore';
import { useLandingStore } from '../store/useLandingStore';
import './WorldAtlasView.css';

const MAP_NATURAL_WIDTH = 1888;
const MAP_NATURAL_HEIGHT = 1248;
const MIN_ZOOM = 0.85;
const MAX_ZOOM = 4.0;

function CategoryIcon({ id, size = 15 }: { id: AtlasCategoryId; size?: number }) {
  switch (id) {
    case 'capital':
      return <Crown size={size} />;
    case 'city':
      return <Home size={size} />;
    case 'fortress':
      return <Castle size={size} />;
    case 'port':
      return <Anchor size={size} />;
    case 'arcane-tower':
      return <Sparkles size={size} />;
    case 'temple':
      return <Gem size={size} />;
    case 'ruins':
      return <Landmark size={size} />;
    case 'dungeon':
      return <Skull size={size} />;
    case 'mountain':
      return <Mountain size={size} />;
    case 'forest':
      return <Trees size={size} />;
    case 'swamp':
      return <Waves size={size} />;
    case 'lake':
      return <Waves size={size} />;
    case 'volcano':
      return <Flame size={size} />;
  }
}

export function WorldAtlasView() {
  const language = useLandingStore((s) => s.language);
  const setLanguage = useLandingStore((s) => s.setLanguage);
  const setActiveView = useLandingStore((s) => s.setActiveView);
  const isAz = language === 'az';

  const locations = useWorldAtlasStore((s) => s.locations);
  const selectedLocationId = useWorldAtlasStore((s) => s.selectedLocationId);
  const searchQuery = useWorldAtlasStore((s) => s.searchQuery);
  const activeCategory = useWorldAtlasStore((s) => s.activeCategory);
  const showGrid = useWorldAtlasStore((s) => s.showGrid);
  const showLabels = useWorldAtlasStore((s) => s.showLabels);
  const showRoutes = useWorldAtlasStore((s) => s.showRoutes);
  const showMinimap = useWorldAtlasStore((s) => s.showMinimap);
  const addPinMode = useWorldAtlasStore((s) => s.addPinMode);

  const selectLocation = useWorldAtlasStore((s) => s.selectLocation);
  const setSearchQuery = useWorldAtlasStore((s) => s.setSearchQuery);
  const toggleCategory = useWorldAtlasStore((s) => s.toggleCategory);
  const clearFilters = useWorldAtlasStore((s) => s.clearFilters);
  const toggleGrid = useWorldAtlasStore((s) => s.toggleGrid);
  const toggleLabels = useWorldAtlasStore((s) => s.toggleLabels);
  const toggleRoutes = useWorldAtlasStore((s) => s.toggleRoutes);
  const toggleMinimap = useWorldAtlasStore((s) => s.toggleMinimap);
  const setAddPinMode = useWorldAtlasStore((s) => s.setAddPinMode);
  const addCustomLocation = useWorldAtlasStore((s) => s.addCustomLocation);
  const deleteCustomLocation = useWorldAtlasStore((s) => s.deleteCustomLocation);
  const exportAtlasJson = useWorldAtlasStore((s) => s.exportAtlasJson);

  const shellRef = useRef<HTMLDivElement | null>(null);
  const viewportRef = useRef<HTMLDivElement | null>(null);
  const minimapRef = useRef<HTMLDivElement | null>(null);

  // Camera transform: base fit size * zoom + pan offset in viewport pixels
  const [viewportSize, setViewportSize] = useState({ width: 1000, height: 700 });
  const [zoom, setZoom] = useState(1.0);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const [isAnimating, setIsAnimating] = useState(false);
  const [isDragging, setIsDragging] = useState(false);
  const [hoveredCell, setHoveredCell] = useState<string>('—');
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [pendingPinCoords, setPendingPinCoords] = useState<{ xPct: number; yPct: number } | null>(null);

  // Draft form for DM custom pin
  const [draftName, setDraftName] = useState('');
  const [draftRegion, setDraftRegion] = useState('');
  const [draftRuler, setDraftRuler] = useState('');
  const [draftPop, setDraftPop] = useState('');
  const [draftCategory, setDraftCategory] = useState<AtlasCategoryId>('city');
  const [draftDanger, setDraftDanger] = useState<DangerLevel>(2);
  const [draftLore, setDraftLore] = useState('');
  const [draftQuest, setDraftQuest] = useState('');

  const dragStartRef = useRef<{ x: number; y: number; panX: number; panY: number; moved: boolean } | null>(null);
  const activePointersRef = useRef<Map<number, { x: number; y: number }>>(new Map());
  const pinchStartRef = useRef<{ dist: number; zoom: number } | null>(null);
  const hasInitializedCameraRef = useRef(false);

  // Compute base fitted dimensions at zoom = 1.0
  const baseStageSize = useMemo(() => {
    const pad = 28;
    const availW = Math.max(320, viewportSize.width - pad);
    const availH = Math.max(240, viewportSize.height - pad);
    const mapRatio = MAP_NATURAL_WIDTH / MAP_NATURAL_HEIGHT;
    const viewRatio = availW / availH;
    if (viewRatio > mapRatio) {
      const h = availH;
      return { width: h * mapRatio, height: h };
    }
    const w = availW;
    return { width: w, height: w / mapRatio };
  }, [viewportSize]);

  const clampPan = useCallback(
    (nextX: number, nextY: number, targetZoom: number) => {
      const scaledW = baseStageSize.width * targetZoom;
      const scaledH = baseStageSize.height * targetZoom;
      const vw = viewportSize.width;
      const vh = viewportSize.height;

      let x = nextX;
      let y = nextY;
      const margin = 80;

      if (scaledW <= vw) {
        x = (vw - scaledW) / 2;
      } else {
        x = Math.min(margin, Math.max(vw - scaledW - margin, x));
      }

      if (scaledH <= vh) {
        y = (vh - scaledH) / 2;
      } else {
        y = Math.min(margin, Math.max(vh - scaledH - margin, y));
      }
      return { x, y };
    },
    [baseStageSize, viewportSize],
  );

  // Observe viewport size changes
  useEffect(() => {
    const el = viewportRef.current;
    if (!el) return;
    const update = () => {
      setViewportSize({ width: el.clientWidth, height: el.clientHeight });
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Center map once viewport dimensions are measured
  useEffect(() => {
    if (viewportSize.width < 100 || viewportSize.height < 100) return;
    if (!hasInitializedCameraRef.current) {
      hasInitializedCameraRef.current = true;
      setPan(clampPan(0, 0, 1.0));
    } else {
      setPan((prev) => clampPan(prev.x, prev.y, zoom));
    }
  }, [baseStageSize, viewportSize, clampPan, zoom]);

  const focusMapPercent = useCallback(
    (xPct: number, yPct: number, targetZoom = 2.25) => {
      const clampedZoom = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, targetZoom));
      const px = (xPct / 100) * baseStageSize.width * clampedZoom;
      const py = (yPct / 100) * baseStageSize.height * clampedZoom;
      const targetX = viewportSize.width / 2 - px;
      const targetY = viewportSize.height / 2 - py;
      setIsAnimating(true);
      setZoom(clampedZoom);
      setPan(clampPan(targetX, targetY, clampedZoom));
      window.setTimeout(() => setIsAnimating(false), 380);
    },
    [baseStageSize, viewportSize, clampPan],
  );

  const resetView = useCallback(() => {
    setIsAnimating(true);
    setZoom(1.0);
    setPan(clampPan(0, 0, 1.0));
    window.setTimeout(() => setIsAnimating(false), 380);
  }, [clampPan]);

  const zoomAtPoint = useCallback(
    (nextZoomRaw: number, clientX?: number, clientY?: number) => {
      const nextZoom = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, nextZoomRaw));
      const rect = viewportRef.current?.getBoundingClientRect();
      const pivotX = clientX !== undefined && rect ? clientX - rect.left : viewportSize.width / 2;
      const pivotY = clientY !== undefined && rect ? clientY - rect.top : viewportSize.height / 2;

      const ratio = nextZoom / zoom;
      const nextX = pivotX - (pivotX - pan.x) * ratio;
      const nextY = pivotY - (pivotY - pan.y) * ratio;

      setIsAnimating(false);
      setZoom(nextZoom);
      setPan(clampPan(nextX, nextY, nextZoom));
    },
    [zoom, pan, viewportSize, clampPan],
  );

  // Keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement | null)?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
      if (e.key === 'Escape') {
        if (pendingPinCoords) setPendingPinCoords(null);
        else if (addPinMode) setAddPinMode(false);
        else selectLocation(null);
      } else if (e.key === '+' || e.key === '=') {
        zoomAtPoint(zoom * 1.2);
      } else if (e.key === '-') {
        zoomAtPoint(zoom / 1.2);
      } else if (e.key === '0') {
        resetView();
      } else if (e.key.toLowerCase() === 'g') {
        toggleGrid();
      } else if (e.key.toLowerCase() === 'l') {
        toggleLabels();
      } else if (e.key.toLowerCase() === 'r') {
        toggleRoutes();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [pendingPinCoords, addPinMode, setAddPinMode, selectLocation, zoom, zoomAtPoint, resetView, toggleGrid, toggleLabels, toggleRoutes]);

  // Fullscreen sync
  useEffect(() => {
    const onFsChange = () => setIsFullscreen(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  const handleToggleFullscreen = () => {
    if (!document.fullscreenElement) {
      shellRef.current?.requestFullscreen?.().catch(() => {});
    } else {
      document.exitFullscreen?.().catch(() => {});
    }
  };

  const handleExportJson = () => {
    const json = exportAtlasJson();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'misty_realms_world_atlas.json';
    a.click();
    URL.revokeObjectURL(url);
  };

  const filteredLocations = useMemo(
    () => filterAtlasLocations(locations, searchQuery, activeCategory),
    [locations, searchQuery, activeCategory],
  );

  const locationById = useMemo(
    () => Object.fromEntries(locations.map((l) => [l.id, l])) as Record<string, WorldAtlasLocation>,
    [locations],
  );

  const selectedLocation = selectedLocationId ? locationById[selectedLocationId] ?? null : null;

  const categoryCounts = useMemo(() => {
    const counts: Partial<Record<AtlasCategoryId, number>> = {};
    for (const loc of locations) {
      counts[loc.category] = (counts[loc.category] ?? 0) + 1;
    }
    return counts;
  }, [locations]);

  const handleSelectAndFocus = (loc: WorldAtlasLocation) => {
    selectLocation(loc.id);
    setMobileSidebarOpen(false);
    focusMapPercent(loc.xPct, loc.yPct, Math.max(zoom, 2.15));
  };

  // Pointer pan / two-finger pinch-zoom / hover cell / add-pin click
  const computeMapPercentFromPointer = (clientX: number, clientY: number) => {
    const rect = viewportRef.current?.getBoundingClientRect();
    if (!rect) return null;
    const vx = clientX - rect.left;
    const vy = clientY - rect.top;
    const mapX = (vx - pan.x) / (baseStageSize.width * zoom);
    const mapY = (vy - pan.y) / (baseStageSize.height * zoom);
    if (mapX < 0 || mapX > 1 || mapY < 0 || mapY > 1) return null;
    return { xPct: mapX * 100, yPct: mapY * 100 };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    if ((e.target as HTMLElement).closest('button, .atlas-minimap, .atlas-bottom-status')) return;
    activePointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    e.currentTarget.setPointerCapture(e.pointerId);

    if (activePointersRef.current.size === 2) {
      const pts = Array.from(activePointersRef.current.values());
      const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
      pinchStartRef.current = { dist: Math.max(10, dist), zoom };
      dragStartRef.current = null;
      setIsDragging(false);
      setIsAnimating(false);
      return;
    }

    dragStartRef.current = { x: e.clientX, y: e.clientY, panX: pan.x, panY: pan.y, moved: false };
    setIsDragging(true);
    setIsAnimating(false);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (activePointersRef.current.has(e.pointerId)) {
      activePointersRef.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    }

    if (activePointersRef.current.size === 2 && pinchStartRef.current) {
      const pts = Array.from(activePointersRef.current.values());
      const dist = Math.hypot(pts[1].x - pts[0].x, pts[1].y - pts[0].y);
      const midX = (pts[0].x + pts[1].x) / 2;
      const midY = (pts[0].y + pts[1].y) / 2;
      const scale = dist / pinchStartRef.current.dist;
      zoomAtPoint(pinchStartRef.current.zoom * scale, midX, midY);
      return;
    }

    const coords = computeMapPercentFromPointer(e.clientX, e.clientY);
    setHoveredCell(coords ? pctToGridCoord(coords.xPct, coords.yPct) : '—');

    if (!dragStartRef.current) return;
    const dx = e.clientX - dragStartRef.current.x;
    const dy = e.clientY - dragStartRef.current.y;
    if (Math.abs(dx) > 4 || Math.abs(dy) > 4) {
      dragStartRef.current.moved = true;
    }
    if (dragStartRef.current.moved) {
      setPan(clampPan(dragStartRef.current.panX + dx, dragStartRef.current.panY + dy, zoom));
    }
  };

  const handlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    activePointersRef.current.delete(e.pointerId);
    if (activePointersRef.current.size < 2) {
      pinchStartRef.current = null;
    }

    const wasClick = dragStartRef.current && !dragStartRef.current.moved;
    dragStartRef.current = null;
    setIsDragging(false);
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    if (wasClick && addPinMode) {
      const coords = computeMapPercentFromPointer(e.clientX, e.clientY);
      if (coords) {
        setPendingPinCoords(coords);
        setDraftName('');
        setDraftRegion('');
        setDraftRuler('');
        setDraftPop('');
        setDraftCategory('city');
        setDraftDanger(2);
        setDraftLore('');
        setDraftQuest('');
      }
    }
  };

  const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    e.preventDefault();
    const factor = e.deltaY < 0 ? 1.15 : 1 / 1.15;
    zoomAtPoint(zoom * factor, e.clientX, e.clientY);
  };

  const handleMinimapJump = (e: React.MouseEvent<HTMLDivElement>) => {
    const rect = minimapRef.current?.getBoundingClientRect();
    if (!rect) return;
    const xPct = Math.max(0, Math.min(100, ((e.clientX - rect.left) / rect.width) * 100));
    const yPct = Math.max(0, Math.min(100, ((e.clientY - rect.top) / rect.height) * 100));
    focusMapPercent(xPct, yPct, Math.max(zoom, 1.8));
  };

  // Compute live viewport rectangle inside minimap (%)
  const minimapRect = useMemo(() => {
    const scaledW = baseStageSize.width * zoom;
    const scaledH = baseStageSize.height * zoom;
    const leftPct = Math.max(0, Math.min(100, (-pan.x / scaledW) * 100));
    const topPct = Math.max(0, Math.min(100, (-pan.y / scaledH) * 100));
    const widthPct = Math.min(100 - leftPct, (viewportSize.width / scaledW) * 100);
    const heightPct = Math.min(100 - topPct, (viewportSize.height / scaledH) * 100);
    return { leftPct, topPct, widthPct, heightPct };
  }, [baseStageSize, zoom, pan, viewportSize]);

  const handleCreateCustomPin = (e: React.FormEvent) => {
    e.preventDefault();
    if (!pendingPinCoords) return;
    addCustomLocation({
      nameAz: draftName,
      nameEn: draftName,
      category: draftCategory,
      region: draftRegion,
      ruler: draftRuler,
      population: draftPop,
      danger: draftDanger,
      lore: draftLore,
      questHook: draftQuest,
      xPct: pendingPinCoords.xPct,
      yPct: pendingPinCoords.yPct,
    });
    setPendingPinCoords(null);
  };

  const stageWidth = baseStageSize.width * zoom;
  const stageHeight = baseStageSize.height * zoom;

  return (
    <div ref={shellRef} className="atlas-shell">
      {/* ================= TOP HEADER BAR ================= */}
      <header className="atlas-header">
        <div className="atlas-header-left">
          <button
            type="button"
            className="atlas-back-btn"
            onClick={() => setActiveView('landing')}
          >
            <ArrowLeft size={14} />
            <span>{isAz ? 'Geri' : 'Hub'}</span>
          </button>

          <div className="atlas-brand">
            <div className="atlas-brand-badge">
              <Compass size={18} />
            </div>
            <div>
              <div className="atlas-brand-title">MISTY REALMS</div>
              <div className="atlas-brand-sub">
                {isAz ? '2D DÜNYA XƏRİTƏSİ · KARTOQRAFİYA' : '2D WORLD ATLAS · CARTOGRAPHY'}
              </div>
            </div>
          </div>

          <button
            type="button"
            className={`atlas-mobile-drawer-btn ${mobileSidebarOpen ? 'is-active' : ''}`}
            onClick={() => setMobileSidebarOpen((v) => !v)}
            aria-expanded={mobileSidebarOpen}
          >
            <List size={14} />
            <span>
              {isAz ? `Yerlər (${locations.length})` : `Places (${locations.length})`}
            </span>
          </button>
        </div>

        <div className="atlas-header-controls">
          <div className="atlas-control-group">
            <button
              type="button"
              className="atlas-icon-btn"
              title={isAz ? 'Uzaqlaşdır (-)' : 'Zoom Out (-)'}
              onClick={() => zoomAtPoint(zoom / 1.22)}
            >
              <ZoomOut size={15} />
            </button>
            <span className="atlas-zoom-readout">{Math.round(zoom * 100)}%</span>
            <button
              type="button"
              className="atlas-icon-btn"
              title={isAz ? 'Yaxınlaşdır (+)' : 'Zoom In (+)'}
              onClick={() => zoomAtPoint(zoom * 1.22)}
            >
              <ZoomIn size={15} />
            </button>
            <button
              type="button"
              className="atlas-icon-btn"
              title={isAz ? 'Görünüşü sıfırla (0)' : 'Reset View (0)'}
              onClick={resetView}
            >
              <RotateCcw size={14} />
            </button>
          </div>

          <div className="atlas-control-group">
            <button
              type="button"
              className={`atlas-icon-btn ${showGrid ? 'is-active' : ''}`}
              title={isAz ? 'Döyüş toru 20×20 (G)' : 'Tactical Grid 20×20 (G)'}
              onClick={toggleGrid}
            >
              <Grid3X3 size={15} />
            </button>
            <button
              type="button"
              className={`atlas-icon-btn ${showLabels ? 'is-active' : ''}`}
              title={isAz ? 'Yer adlarını göstər (L)' : 'Show Location Labels (L)'}
              onClick={toggleLabels}
            >
              <Tag size={15} />
            </button>
            <button
              type="button"
              className={`atlas-icon-btn ${showRoutes ? 'is-active' : ''}`}
              title={isAz ? 'Səfər yolları (R)' : 'Travel Routes (R)'}
              onClick={toggleRoutes}
            >
              <Route size={15} />
            </button>
            <button
              type="button"
              className={`atlas-icon-btn ${showMinimap ? 'is-active' : ''}`}
              title={isAz ? 'Minixəritə' : 'Minimap'}
              onClick={toggleMinimap}
            >
              <MapIcon size={15} />
            </button>
          </div>

          <div className="atlas-control-group">
            <button
              type="button"
              className={`atlas-icon-btn ${addPinMode ? 'is-accent' : ''}`}
              onClick={() => setAddPinMode(!addPinMode)}
              title={isAz ? 'Xəritəyə yeni DM məkanı əlavə et' : 'Add custom DM landmark pin'}
            >
              <MapPinPlus size={14} />
              <span>{isAz ? 'Yer Əlavə Et' : 'Add Pin'}</span>
            </button>
            <button
              type="button"
              className="atlas-icon-btn"
              onClick={handleExportJson}
              title={isAz ? 'Atlas JSON yüklə' : 'Export Atlas JSON'}
            >
              <Download size={14} />
            </button>
            <button
              type="button"
              className="atlas-icon-btn"
              onClick={handleToggleFullscreen}
              title={isAz ? 'Tam ekran' : 'Fullscreen'}
            >
              {isFullscreen ? <Minimize2 size={14} /> : <Maximize2 size={14} />}
            </button>
          </div>

          <div className="atlas-control-group">
            <Globe size={13} style={{ marginLeft: 5, color: '#a9967e' }} />
            <button
              type="button"
              className={`atlas-icon-btn ${language === 'en' ? 'is-active' : ''}`}
              onClick={() => setLanguage('en')}
            >
              EN
            </button>
            <button
              type="button"
              className={`atlas-icon-btn ${language === 'az' ? 'is-active' : ''}`}
              onClick={() => setLanguage('az')}
            >
              AZ
            </button>
          </div>
        </div>
      </header>

      {/* ================= MAIN WORKSPACE ================= */}
      <div className="atlas-body">
        {mobileSidebarOpen && (
          <div
            className="atlas-mobile-backdrop"
            onClick={() => setMobileSidebarOpen(false)}
          />
        )}

        {/* LEFT SIDEBAR: LOCATIONS & 13 CATEGORY FILTERS */}
        <aside className={`atlas-sidebar ${mobileSidebarOpen ? 'is-mobile-open' : ''}`}>
          <div className="atlas-sidebar-head">
            <div className="atlas-sidebar-head-row">
              <div>
                <h1 className="atlas-sidebar-title">{isAz ? 'Yerlər' : 'Locations'}</h1>
                <div className="atlas-sidebar-meta">
                  {locations.length} {isAz ? 'MƏŞHUR YER' : 'LANDMARKS'} • {ATLAS_CATEGORIES.length}{' '}
                  {isAz ? 'KATEQORİYA' : 'CATEGORIES'}
                </div>
              </div>
              <button
                type="button"
                className="atlas-sidebar-close-btn"
                onClick={() => setMobileSidebarOpen(false)}
                aria-label={isAz ? 'Siyahını bağla' : 'Close locations'}
              >
                <X size={16} />
              </button>
            </div>

            <div className="atlas-search-wrap">
              <Search size={14} className="atlas-search-icon" />
              <input
                type="text"
                className="atlas-search-input"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={
                  isAz
                    ? 'Yer, region və ya əfsanə axtar...'
                    : 'Search location, region, or lore...'
                }
              />
              {(searchQuery || activeCategory) && (
                <button
                  type="button"
                  className="atlas-search-clear"
                  onClick={clearFilters}
                  aria-label="Clear filters"
                >
                  <X size={14} />
                </button>
              )}
            </div>
          </div>

          <div className="atlas-chips-wrap">
            {ATLAS_CATEGORIES.map((cat) => {
              const count = categoryCounts[cat.id] ?? 0;
              const isActive = activeCategory === cat.id;
              return (
                <button
                  key={cat.id}
                  type="button"
                  className={`atlas-chip ${isActive ? 'is-active' : ''}`}
                  onClick={() => toggleCategory(cat.id)}
                >
                  <span style={{ color: cat.color, display: 'inline-flex' }}>
                    <CategoryIcon id={cat.id} size={12} />
                  </span>
                  <span>{isAz ? cat.label.az : cat.label.en}</span>
                  <span className="atlas-chip-count">{count}</span>
                </button>
              );
            })}
          </div>

          <div className="atlas-poi-list">
            {filteredLocations.length === 0 ? (
              <div style={{ padding: 20, textAlign: 'center', color: '#9e8a71', fontSize: 13 }}>
                {isAz ? 'Uyğun yer tapılmadı.' : 'No matching landmarks found.'}
              </div>
            ) : (
              filteredLocations.map((loc) => {
                const cat = CATEGORY_MAP[loc.category];
                const dangerMeta = DANGER_LABELS[loc.danger];
                const isSelected = selectedLocationId === loc.id;
                return (
                  <button
                    key={loc.id}
                    type="button"
                    className={`atlas-poi-card ${isSelected ? 'is-selected' : ''}`}
                    onClick={() => handleSelectAndFocus(loc)}
                  >
                    <div
                      className="atlas-poi-icon-box"
                      style={{ color: cat.color, background: cat.bgTint, borderColor: `${cat.color}55` }}
                    >
                      <CategoryIcon id={loc.category} size={16} />
                    </div>
                    <div className="atlas-poi-text">
                      <div className="atlas-poi-name">{isAz ? loc.name.az : loc.name.en}</div>
                      <div className="atlas-poi-region">{isAz ? loc.region.az : loc.region.en}</div>
                    </div>
                    <div className="atlas-poi-right">
                      <div className="atlas-danger-dots" title={isAz ? dangerMeta.az : dangerMeta.en}>
                        {[1, 2, 3, 4].map((lvl) => (
                          <span
                            key={lvl}
                            className="atlas-danger-dot"
                            style={lvl <= loc.danger ? { background: dangerMeta.color } : undefined}
                          />
                        ))}
                      </div>
                      <span className="atlas-poi-coord">{loc.gridCoord}</span>
                    </div>
                  </button>
                );
              })
            )}
          </div>

          <div className="atlas-sidebar-footer">
            <strong>MISTY REALMS</strong> —{' '}
            {isAz
              ? 'əfsanələr diyarı. Yerləri seç, 2D xəritədə tap, tapşırıq ipucunu oxu.'
              : 'living realms. Pick a landmark, chart routes, and read DM hooks.'}
          </div>
        </aside>

        {/* CENTER INTERACTIVE 2D PARCHMENT MAP */}
        <main
          ref={viewportRef}
          className={`atlas-viewport ${isDragging ? 'is-dragging' : ''} ${addPinMode ? 'is-add-pin' : ''}`}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          onWheel={handleWheel}
          onDoubleClick={(e) => {
            if (!addPinMode) zoomAtPoint(zoom * 1.4, e.clientX, e.clientY);
          }}
        >
          {addPinMode && (
            <div className="atlas-add-pin-banner">
              <MapPinPlus size={15} />
              <span>
                {isAz
                  ? 'Yeni məkan qoymaq üçün xəritədə istədiyin nöqtəyə kliklə'
                  : 'Click anywhere on the 2D map to drop a new custom DM landmark'}
              </span>
              <button
                type="button"
                className="atlas-icon-btn"
                onClick={() => setAddPinMode(false)}
              >
                <X size={14} />
              </button>
            </div>
          )}

          <div
            className={`atlas-map-stage ${isAnimating ? 'is-animating' : ''} ${zoom < 1.55 ? 'is-overview-zoom' : ''}`}
            style={{
              width: stageWidth,
              height: stageHeight,
              transform: `translate3d(${pan.x}px, ${pan.y}px, 0)`,
            }}
          >
            <img
              src={WORLD_MAP_IMAGE_URL}
              alt={isAz ? 'Misty Realms 2D Dünya Xəritəsi' : 'Misty Realms 2D World Atlas'}
              className="atlas-map-image"
              draggable={false}
            />

            {/* Optional Travel Routes Layer */}
            {showRoutes && (
              <svg
                className="atlas-routes-svg"
                viewBox="0 0 100 100"
                preserveAspectRatio="none"
              >
                {DEFAULT_ATLAS_ROUTES.map((route) => {
                  const from = locationById[route.fromId];
                  const to = locationById[route.toId];
                  if (!from || !to) return null;
                  const isHighlighted =
                    selectedLocationId === route.fromId || selectedLocationId === route.toId;
                  const stroke =
                    route.kind === 'sea'
                      ? isHighlighted
                        ? '#67e8f9'
                        : 'rgba(103, 232, 249, 0.55)'
                      : route.kind === 'road'
                        ? isHighlighted
                          ? '#fbbf24'
                          : 'rgba(253, 224, 152, 0.65)'
                        : isHighlighted
                          ? '#fdba74'
                          : 'rgba(214, 188, 150, 0.45)';
                  return (
                    <line
                      key={route.id}
                      x1={from.xPct}
                      y1={from.yPct}
                      x2={to.xPct}
                      y2={to.yPct}
                      stroke={stroke}
                      strokeWidth={isHighlighted ? 0.34 : 0.22}
                      strokeDasharray={route.kind === 'sea' ? '0.8 0.7' : '1.1 0.65'}
                      strokeLinecap="round"
                    />
                  );
                })}
              </svg>
            )}

            {/* Optional 20x20 Tactical Coordinate Grid (A-T x 1-20) */}
            {showGrid && (
              <div className="atlas-grid-overlay">
                <div className="atlas-grid-lines" />
                <div className="atlas-grid-col-labels">
                  {Array.from({ length: WORLD_MAP_GRID_COLS }, (_, idx) => (
                    <span key={idx} className="atlas-grid-tick">
                      {idx + 1}
                    </span>
                  ))}
                </div>
                <div className="atlas-grid-row-labels">
                  {GRID_ROW_LETTERS.split('').map((letter) => (
                    <span key={letter} className="atlas-grid-tick">
                      {letter}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* Interactive POI Pins */}
            {filteredLocations.map((loc) => {
              const cat = CATEGORY_MAP[loc.category];
              const dangerMeta = DANGER_LABELS[loc.danger];
              const isSelected = selectedLocationId === loc.id;
              return (
                <button
                  key={loc.id}
                  type="button"
                  className={`atlas-map-pin ${isSelected ? 'is-selected' : ''}`}
                  style={{
                    left: `${loc.xPct}%`,
                    top: `${loc.yPct}%`,
                  }}
                  onClick={(e) => {
                    e.stopPropagation();
                    handleSelectAndFocus(loc);
                  }}
                  title={`${isAz ? loc.name.az : loc.name.en} (${loc.gridCoord})`}
                >
                  {showLabels && (
                    <span className="atlas-pin-label">
                      <span>{isAz ? loc.name.az : loc.name.en}</span>
                      <span className="atlas-pin-coord">{loc.gridCoord}</span>
                    </span>
                  )}
                  <span className="atlas-pin-circle" style={{ color: cat.color }}>
                    <CategoryIcon id={loc.category} size={13} />
                    <span
                      className="atlas-pin-danger-pip"
                      style={{ background: dangerMeta.color }}
                    />
                  </span>
                </button>
              );
            })}
          </div>

          {/* Bottom-Left Live Status Bar */}
          <div className="atlas-bottom-status">
            <span className="atlas-status-cell">
              <Grid3X3 size={12} />
              <span>{hoveredCell}</span>
            </span>
            <span className="atlas-status-divider" />
            <span>{Math.round(zoom * 100)}%</span>
            <span className="atlas-status-divider" />
            <span>{isAz ? '1 hücrə ≈ 100 mil' : '1 cell ≈ 100 mi'}</span>
          </div>

          {/* Bottom-Right Click-to-Pan Minimap */}
          {showMinimap && (
            <div
              ref={minimapRef}
              className="atlas-minimap"
              onClick={handleMinimapJump}
              title={isAz ? 'Minixəritə — keçid üçün kliklə' : 'Minimap — click to jump'}
            >
              <img
                src={WORLD_MAP_IMAGE_URL}
                alt="Minimap"
                className="atlas-minimap-img"
                draggable={false}
              />
              {filteredLocations.map((loc) => (
                <span
                  key={loc.id}
                  className="atlas-minimap-dot"
                  style={{
                    left: `${loc.xPct}%`,
                    top: `${loc.yPct}%`,
                    background:
                      selectedLocationId === loc.id ? '#ffffff' : CATEGORY_MAP[loc.category].color,
                  }}
                />
              ))}
              <div
                className="atlas-minimap-viewport-box"
                style={{
                  left: `${minimapRect.leftPct}%`,
                  top: `${minimapRect.topPct}%`,
                  width: `${minimapRect.widthPct}%`,
                  height: `${minimapRect.heightPct}%`,
                }}
              />
              <span className="atlas-minimap-caption">
                {isAz ? 'Minixəritə — klik ilə keç' : 'Minimap — click to pan'}
              </span>
            </div>
          )}
        </main>

        {/* RIGHT LOCATION INSPECTOR DRAWER */}
        {selectedLocation && (
          <aside className="atlas-inspector">
            {(() => {
              const cat = CATEGORY_MAP[selectedLocation.category];
              const dangerMeta = DANGER_LABELS[selectedLocation.danger];
              return (
                <>
                  <div className="atlas-inspector-head">
                    <div className="atlas-inspector-title-wrap">
                      <div
                        className="atlas-inspector-badge"
                        style={{
                          color: cat.color,
                          background: cat.bgTint,
                          borderColor: `${cat.color}66`,
                        }}
                      >
                        <CategoryIcon id={selectedLocation.category} size={20} />
                      </div>
                      <div>
                        <div className="atlas-inspector-cat" style={{ color: cat.color }}>
                          {isAz ? cat.label.az : cat.label.en}
                        </div>
                        <h2 className="atlas-inspector-name">
                          {isAz ? selectedLocation.name.az : selectedLocation.name.en}
                        </h2>
                      </div>
                    </div>
                    <button
                      type="button"
                      className="atlas-inspector-close"
                      onClick={() => selectLocation(null)}
                      aria-label="Close panel"
                    >
                      <X size={16} />
                    </button>
                  </div>

                  <div className="atlas-inspector-scroll">
                    <div className="atlas-inspector-ruler">
                      <Crown size={14} style={{ color: '#f6c46e', flexShrink: 0 }} />
                      <span>{isAz ? selectedLocation.ruler.az : selectedLocation.ruler.en}</span>
                    </div>

                    <div className="atlas-meta-grid">
                      <div className="atlas-meta-card">
                        <div className="atlas-meta-label">
                          <MapPin size={11} />
                          <span>{isAz ? 'REGION' : 'REGION'}</span>
                        </div>
                        <div className="atlas-meta-val">
                          {isAz ? selectedLocation.region.az : selectedLocation.region.en}
                        </div>
                      </div>

                      <div className="atlas-meta-card">
                        <div className="atlas-meta-label">
                          <Users size={11} />
                          <span>{isAz ? 'ƏHALİ' : 'POPULATION'}</span>
                        </div>
                        <div className="atlas-meta-val">
                          {isAz ? selectedLocation.population.az : selectedLocation.population.en}
                        </div>
                      </div>

                      <div className="atlas-meta-card">
                        <div className="atlas-meta-label">
                          <Grid3X3 size={11} />
                          <span>{isAz ? 'KOORDİNAT' : 'COORDINATE'}</span>
                        </div>
                        <div className="atlas-meta-val">{selectedLocation.gridCoord}</div>
                      </div>

                      <div className="atlas-meta-card">
                        <div className="atlas-meta-label">
                          <Shield size={11} />
                          <span>{isAz ? 'TƏHLÜKƏ' : 'DANGER'}</span>
                        </div>
                        <div className="atlas-meta-val" style={{ color: dangerMeta.color }}>
                          {isAz ? dangerMeta.az : dangerMeta.en}
                        </div>
                      </div>
                    </div>

                    <div>
                      <div className="atlas-danger-section-label">
                        {isAz ? 'TƏHLÜKƏ SƏVİYYƏSİ' : 'DANGER RATING'}
                      </div>
                      <div className="atlas-danger-bars">
                        {[1, 2, 3, 4].map((lvl) => (
                          <div
                            key={lvl}
                            className="atlas-danger-seg"
                            style={
                              lvl <= selectedLocation.danger
                                ? { background: dangerMeta.color }
                                : undefined
                            }
                          />
                        ))}
                      </div>
                    </div>

                    <p className="atlas-lore-text">
                      {isAz ? selectedLocation.lore.az : selectedLocation.lore.en}
                    </p>

                    <div className="atlas-quest-box">
                      <div className="atlas-quest-head">
                        <ScrollText size={13} />
                        <span>{isAz ? 'TAPŞIRIQ İPUCU' : 'DM QUEST HOOK'}</span>
                      </div>
                      <p className="atlas-quest-body">
                        {isAz ? selectedLocation.questHook.az : selectedLocation.questHook.en}
                      </p>
                    </div>

                    <div className="atlas-inspector-actions">
                      <button
                        type="button"
                        className="atlas-primary-btn"
                        onClick={() =>
                          focusMapPercent(selectedLocation.xPct, selectedLocation.yPct, 2.75)
                        }
                      >
                        <Crosshair size={14} />
                        <span>{isAz ? 'XƏRİTƏDƏ GÖSTƏR' : 'FOCUS ON MAP'}</span>
                      </button>

                      <div className="atlas-secondary-row">
                        <button
                          type="button"
                          className="atlas-secondary-btn"
                          onClick={() => setActiveView('building-studio')}
                        >
                          <Hammer size={13} />
                          <span>{isAz ? 'Ev Qurucuda Tik' : 'Build Here'}</span>
                        </button>

                        {selectedLocation.isCustom && (
                          <button
                            type="button"
                            className="atlas-secondary-btn is-danger"
                            onClick={() => deleteCustomLocation(selectedLocation.id)}
                          >
                            <Trash2 size={13} />
                            <span>{isAz ? 'Sil' : 'Delete'}</span>
                          </button>
                        )}
                      </div>
                    </div>
                  </div>

                  <div className="atlas-inspector-foot">
                    <span>
                      {isAz
                        ? `MISTY REALMS SALNAMƏSİ • SƏH. ${selectedLocation.chroniclePage}`
                        : `MISTY REALMS CHRONICLE • PG. ${selectedLocation.chroniclePage}`}
                    </span>
                    <span>
                      {selectedLocation.xPct.toFixed(0)}% · {selectedLocation.yPct.toFixed(0)}%
                    </span>
                  </div>
                </>
              );
            })()}
          </aside>
        )}
      </div>

      {/* ================= ADD CUSTOM DM PIN MODAL ================= */}
      {pendingPinCoords && (
        <div
          className="atlas-modal-backdrop"
          onClick={(e) => {
            if (e.target === e.currentTarget) setPendingPinCoords(null);
          }}
        >
          <form className="atlas-modal-card" onSubmit={handleCreateCustomPin}>
            <div className="atlas-modal-head">
              <h3>
                {isAz ? 'Yeni Xəritə Məkanı' : 'New Atlas Landmark'} (
                {pctToGridCoord(pendingPinCoords.xPct, pendingPinCoords.yPct)})
              </h3>
              <button
                type="button"
                className="atlas-inspector-close"
                onClick={() => setPendingPinCoords(null)}
              >
                <X size={15} />
              </button>
            </div>

            <div className="atlas-field">
              <label>{isAz ? 'Məkanın Adı' : 'Landmark Name'}</label>
              <input
                type="text"
                required
                autoFocus
                value={draftName}
                onChange={(e) => setDraftName(e.target.value)}
                placeholder={isAz ? 'Məs: Gümüş Qüllə' : 'e.g. Silver Watchtower'}
              />
            </div>

            <div className="atlas-field-grid">
              <div className="atlas-field">
                <label>{isAz ? 'Kateqoriya' : 'Category'}</label>
                <select
                  value={draftCategory}
                  onChange={(e) => setDraftCategory(e.target.value as AtlasCategoryId)}
                >
                  {ATLAS_CATEGORIES.map((c) => (
                    <option key={c.id} value={c.id}>
                      {isAz ? c.label.az : c.label.en}
                    </option>
                  ))}
                </select>
              </div>

              <div className="atlas-field">
                <label>{isAz ? 'Təhlükə' : 'Danger'}</label>
                <select
                  value={draftDanger}
                  onChange={(e) => setDraftDanger(Number(e.target.value) as DangerLevel)}
                >
                  {([1, 2, 3, 4] as DangerLevel[]).map((lvl) => (
                    <option key={lvl} value={lvl}>
                      {lvl}/4 — {isAz ? DANGER_LABELS[lvl].az : DANGER_LABELS[lvl].en}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="atlas-field-grid">
              <div className="atlas-field">
                <label>{isAz ? 'Region' : 'Region'}</label>
                <input
                  type="text"
                  value={draftRegion}
                  onChange={(e) => setDraftRegion(e.target.value)}
                  placeholder={isAz ? 'Mərkəzi Düzənliklər' : 'Central Heartland'}
                />
              </div>
              <div className="atlas-field">
                <label>{isAz ? 'Rəhbər / Sahib' : 'Ruler / Guardian'}</label>
                <input
                  type="text"
                  value={draftRuler}
                  onChange={(e) => setDraftRuler(e.target.value)}
                  placeholder={isAz ? 'Baron Vael' : 'Baron Vael'}
                />
              </div>
            </div>

            <div className="atlas-field">
              <label>{isAz ? 'Əhali' : 'Population'}</label>
              <input
                type="text"
                value={draftPop}
                onChange={(e) => setDraftPop(e.target.value)}
                placeholder={isAz ? '2 400 sakin' : '2,400 residents'}
              />
            </div>

            <div className="atlas-field">
              <label>{isAz ? 'Əfsanə / Təsvir' : 'Lore Description'}</label>
              <textarea
                rows={2}
                value={draftLore}
                onChange={(e) => setDraftLore(e.target.value)}
                placeholder={isAz ? 'Bu yerin tarixi və ab-havası...' : 'History and atmosphere...'}
              />
            </div>

            <div className="atlas-field">
              <label>{isAz ? 'Tapşırıq İpucu (DM Hook)' : 'DM Quest Hook'}</label>
              <textarea
                rows={2}
                value={draftQuest}
                onChange={(e) => setDraftQuest(e.target.value)}
                placeholder={isAz ? 'Oyunçuları bura çəkən sirr...' : 'Mystery drawing players here...'}
              />
            </div>

            <button type="submit" className="atlas-primary-btn">
              <MapPinPlus size={14} />
              <span>{isAz ? 'Xəritəyə Əlavə Et' : 'Save Landmark to Map'}</span>
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
