import { Compass, Eye, Flame, Move, RotateCcw, Sparkles } from 'lucide-react';
import { useTabletopMapStore, type MapTool } from '../../store/useTabletopMapStore';
import { useLandingStore } from '../../store/useLandingStore';
import { useGameEngineStore } from '../../store/useGameEngineStore';

function headingFromYaw(yaw: number): number {
  const deg = (-yaw * 180) / Math.PI;
  return ((deg % 360) + 360) % 360;
}

/**
 * Arcane mist portal overlay shown during the 1.2s camera dive into / return from the Tabletop Living Map,
 * plus compact floating Scry & Fog-of-War controls matching Table One's dark-fantasy aesthetic.
 */
export function TabletopScryHud({ currentPlayerId }: { currentPlayerId: string }) {
  const language = useLandingStore((s) => s.language);
  const isAz = language === 'az';
  const activeRoleView = useGameEngineStore((s) => s.activeRoleView);
  const isDmView = activeRoleView === 'dm';

  const mode = useTabletopMapStore((s) => s.mapViewMode);
  const phase = useTabletopMapStore((s) => s.transitionPhase);
  const progress = useTabletopMapStore((s) => s.transitionProgress);
  const activeScryId = useTabletopMapStore((s) => s.activeScryPlayerId);
  const players = useTabletopMapStore((s) => s.playerStates);
  const pov = useTabletopMapStore((s) => (s.activeScryPlayerId ? s.scryStates[s.activeScryPlayerId] : undefined));
  const mapTool = useTabletopMapStore((s) => s.mapTool);
  const setMapTool = useTabletopMapStore((s) => s.setMapTool);
  const enterScryMode = useTabletopMapStore((s) => s.enterScryMode);
  const exitScryMode = useTabletopMapStore((s) => s.exitScryMode);
  const revealEverything = useTabletopMapStore((s) => s.revealEverything);
  const resetFog = useTabletopMapStore((s) => s.resetFog);
  const scryAutoOrbit = useTabletopMapStore((s) => s.scryAutoOrbit);
  const setScryAutoOrbit = useTabletopMapStore((s) => s.setScryAutoOrbit);

  const playerList = Object.values(players);
  const targetHeroId = players[currentPlayerId] ? currentPlayerId : playerList[0]?.playerId;
  const scryPlayer = activeScryId ? players[activeScryId] : undefined;
  const busy = phase !== 'idle';
  const scrying = mode === 'scrying';
  const mistPeak = phase !== 'idle' ? Math.min(1, Math.pow(1 - Math.abs(progress * 2 - 1), 0.8) * 1.15) : 0;

  return (
    <>
      {/* Arcane Portal Mist Transition Overlay */}
      {phase !== 'idle' && (
        <div
          style={{
            position: 'fixed',
            inset: 0,
            zIndex: 60,
            pointerEvents: 'none',
            opacity: mistPeak,
            background:
              'radial-gradient(circle at 50% 50%, rgba(168, 132, 255, 0.58) 0%, rgba(92, 66, 175, 0.36) 38%, rgba(15, 12, 28, 0.08) 78%)',
            backdropFilter: 'blur(4px)',
          }}
        />
      )}

      {/* Scry 360° Mode Top Banner & Compass */}
      {scrying && (
        <div
          style={{
            position: 'fixed',
            top: 66,
            left: '50%',
            transform: 'translateX(-50%)',
            zIndex: 48,
            display: 'flex',
            alignItems: 'center',
            gap: 10,
            padding: '8px 14px',
            borderRadius: 999,
            background: 'rgba(14, 11, 20, 0.86)',
            border: '1px solid rgba(139, 92, 246, 0.5)',
            color: '#f4ece0',
            boxShadow: '0 10px 30px rgba(0,0,0,0.55)',
            backdropFilter: 'blur(10px)',
            fontSize: 13,
          }}
        >
          <Compass size={16} color="#a78bfa" />
          <strong>{scryPlayer?.name ?? (isAz ? 'Sehrli Baxış' : 'Scry POV')}</strong>
          {pov && (
            <span style={{ opacity: 0.78, fontFamily: 'monospace', fontSize: 12 }}>
              {Math.round(headingFromYaw(pov.yaw))}° · R {Math.round(pov.revealRadius)}m
            </span>
          )}
          <button
            type="button"
            onClick={() => setScryAutoOrbit(!scryAutoOrbit)}
            style={{
              padding: '4px 9px',
              borderRadius: 999,
              border: '1px solid rgba(255,255,255,0.18)',
              background: scryAutoOrbit ? 'rgba(139, 92, 246, 0.35)' : 'rgba(255,255,255,0.06)',
              color: '#fff',
              cursor: 'pointer',
              fontSize: 12,
            }}
          >
            {isAz ? '360° Fırlat' : 'Auto-Orbit'}
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={() => exitScryMode()}
            style={{
              padding: '5px 12px',
              borderRadius: 999,
              border: '1px solid rgba(245, 198, 96, 0.65)',
              background: 'linear-gradient(135deg, #c98f2a, #8d5c16)',
              color: '#140e06',
              fontWeight: 700,
              cursor: 'pointer',
              fontSize: 12,
            }}
          >
            {isAz ? '↩ Masaya Qayıt' : '↩ Return to Table'}
          </button>
        </div>
      )}

      {/* Compact Floating Living-Map Action Pill (Tabletop Mode) */}
      {!scrying && targetHeroId && (
        <div
          style={{
            position: 'fixed',
            top: 64,
            right: 16,
            zIndex: 35,
            display: 'flex',
            alignItems: 'center',
            gap: 6,
            padding: '6px 10px',
            borderRadius: 12,
            background: 'rgba(18, 13, 10, 0.84)',
            border: '1px solid rgba(212, 168, 75, 0.35)',
            color: '#f3e7d3',
            boxShadow: '0 8px 24px rgba(0,0,0,0.45)',
            backdropFilter: 'blur(10px)',
            fontSize: 12,
          }}
        >
          <button
            type="button"
            disabled={busy}
            onClick={() => enterScryMode(targetHeroId)}
            title={isAz ? 'Xəritənin içinə daxil olub ətrafa 360° bax' : 'Dive into the map for 360° Scry POV'}
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              padding: '5px 10px',
              borderRadius: 8,
              border: '1px solid rgba(167, 139, 250, 0.55)',
              background: 'rgba(109, 40, 217, 0.35)',
              color: '#ede9fe',
              fontWeight: 600,
              cursor: 'pointer',
              fontSize: 12,
            }}
          >
            <Sparkles size={13} />
            {isAz ? 'Xəritəyə Gir (360°)' : 'Scry Map (360°)'}
          </button>

          {isDmView && (
            <>
              {(['inspect', 'reveal', 'move'] as MapTool[]).map((tool) => {
                const active = mapTool === tool;
                const Icon = tool === 'reveal' ? Flame : tool === 'move' ? Move : Eye;
                const label =
                  tool === 'reveal'
                    ? isAz
                      ? 'Duman Aç'
                      : 'Reveal'
                    : tool === 'move'
                      ? isAz
                        ? 'Köçür'
                        : 'Move'
                      : isAz
                        ? 'Bax'
                        : 'Inspect';
                return (
                  <button
                    key={tool}
                    type="button"
                    onClick={() => setMapTool(tool)}
                    style={{
                      display: 'inline-flex',
                      alignItems: 'center',
                      gap: 4,
                      padding: '5px 8px',
                      borderRadius: 7,
                      border: active ? '1px solid #e5b856' : '1px solid rgba(255,255,255,0.12)',
                      background: active ? 'rgba(212, 168, 75, 0.25)' : 'rgba(255,255,255,0.04)',
                      color: active ? '#fde68a' : '#d6cbb8',
                      cursor: 'pointer',
                      fontSize: 11,
                    }}
                  >
                    <Icon size={12} />
                    {label}
                  </button>
                );
              })}
              <button
                type="button"
                onClick={() => revealEverything('party')}
                title={isAz ? 'Bütün dumanı aç' : 'Reveal all fog'}
                style={{
                  padding: '5px 7px',
                  borderRadius: 7,
                  border: '1px solid rgba(255,255,255,0.12)',
                  background: 'rgba(255,255,255,0.04)',
                  color: '#d6cbb8',
                  cursor: 'pointer',
                  fontSize: 11,
                }}
              >
                {isAz ? 'Hamısı' : 'All'}
              </button>
              <button
                type="button"
                onClick={() => resetFog()}
                title={isAz ? 'Dumanı sıfırla' : 'Reset fog'}
                style={{
                  padding: '5px 6px',
                  borderRadius: 7,
                  border: '1px solid rgba(255,255,255,0.12)',
                  background: 'rgba(255,255,255,0.04)',
                  color: '#d6cbb8',
                  cursor: 'pointer',
                }}
              >
                <RotateCcw size={12} />
              </button>
            </>
          )}
        </div>
      )}
    </>
  );
}
