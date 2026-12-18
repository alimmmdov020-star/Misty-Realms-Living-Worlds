import { useState } from 'react';
import {
  CheckCircle2,
  Coins,
  Compass,
  Crown,
  Gift,
  MapPin,
  Navigation,
  ScrollText,
  Sliders,
  Sparkles,
  UserPlus,
  X,
} from 'lucide-react';
import {
  computeEffectiveQuest,
  DmEconomyState,
  PlayerQuestProgressState,
  REWARD_ITEM_CATALOG,
  WorldNpcSpec,
} from '../world-forge/worldNpcQuestEngine';
import { playSfx } from '../audio/soundEngine';

interface NpcQuestDialogProps {
  npc: WorldNpcSpec;
  isAz: boolean;
  progress: PlayerQuestProgressState;
  economy: DmEconomyState;
  playerX: number;
  playerZ: number;
  onClose: () => void;
  onAccept: (npcId: string) => void;
  onComplete: (npc: WorldNpcSpec) => void;
  onTravelToTarget: (x: number, z: number) => void;
  onUpdateOverride: (npcId: string, patch: { customTitle?: string; customGold?: number; customItemId?: string }) => void;
}

export function NpcQuestDialogModal({
  npc,
  isAz,
  progress,
  economy,
  playerX,
  playerZ,
  onClose,
  onAccept,
  onComplete,
  onTravelToTarget,
  onUpdateOverride,
}: NpcQuestDialogProps) {
  const eff = computeEffectiveQuest(npc.quest, economy);
  const isCompleted = progress.completedQuestNpcIds.includes(npc.id);
  const isActive = progress.activeQuestNpcIds.includes(npc.id);
  const isReady = progress.readyToTurnInNpcIds.includes(npc.id);
  const distToTarget = Math.round(Math.hypot(playerX - npc.quest.targetX, playerZ - npc.quest.targetZ));

  const [showDmEdit, setShowDmEdit] = useState(false);
  const currentOverride = economy.overrides[npc.id];
  const [editTitle, setEditTitle] = useState(currentOverride?.customTitle ?? (isAz ? npc.quest.titleAz : npc.quest.titleEn));
  const [editGold, setEditGold] = useState(String(currentOverride?.customGold ?? eff.goldReward));
  const [editItemId, setEditItemId] = useState(currentOverride?.customItemId ?? npc.quest.itemReward.id);

  const handleSaveDmEdit = () => {
    const parsedGold = Number(editGold);
    onUpdateOverride(npc.id, {
      customTitle: editTitle.trim() || undefined,
      customGold: Number.isFinite(parsedGold) && parsedGold >= 0 ? Math.round(parsedGold) : undefined,
      customItemId: editItemId,
    });
    playSfx('click');
    setShowDmEdit(false);
  };

  return (
    <div className="wf-npc-dialog-card" data-testid="wf-npc-dialog">
      <div className="wf-npc-dialog-head">
        <div>
          <span className="wf-npc-role-tag">
            {isAz ? npc.roleAz : npc.roleEn}
            {npc.isDmSpawned ? ' · DM' : ''}
          </span>
          <h3>{npc.name}</h3>
        </div>
        <button
          type="button"
          className="wf-icon-btn"
          onClick={onClose}
          aria-label={isAz ? 'Bağla' : 'Close'}
        >
          <X size={14} />
        </button>
      </div>

      <p className="wf-npc-greeting">“{isAz ? npc.greetingAz : npc.greetingEn}”</p>

      <div className="wf-quest-box">
        <div className="wf-quest-box-top">
          <span className="wf-quest-kicker">
            <ScrollText size={12} />
            <span>{isAz ? 'SEED GÖRƏVİ' : 'SEED QUEST'}</span>
          </span>
          {eff.isDmCustomized && (
            <span className="wf-dm-tuned-tag">
              <Crown size={11} /> DM {economy.goldMultiplier.toFixed(2)}×
            </span>
          )}
        </div>

        <strong className="wf-quest-title">{isAz ? eff.titleAz : eff.titleEn}</strong>
        <p className="wf-quest-desc">{isAz ? npc.quest.descAz : npc.quest.descEn}</p>

        <div className="wf-quest-meta-row">
          <span>
            <MapPin size={12} /> {isAz ? npc.quest.targetLabelAz : npc.quest.targetLabelEn} ({distToTarget}m)
          </span>
        </div>

        <div className="wf-quest-rewards">
          <span className="wf-reward-chip is-gold" data-testid="wf-quest-gold-reward">
            <Coins size={13} /> +{eff.goldReward} {isAz ? 'Qızıl' : 'Gold'}
          </span>
          <span className="wf-reward-chip">
            <Sparkles size={12} /> +{eff.xpReward} XP
          </span>
          <span className="wf-reward-chip is-item">
            <Gift size={12} /> {eff.itemReward.emoji} {isAz ? eff.itemReward.nameAz : eff.itemReward.nameEn}
          </span>
        </div>
      </div>

      {/* Inline DM Quest & Reward Override Editor */}
      {economy.dmModeEnabled && (
        <div className="wf-dm-inline-wrap">
          <button
            type="button"
            className="wf-dm-inline-toggle"
            onClick={() => setShowDmEdit((v) => !v)}
          >
            <Sliders size={12} />
            <span>
              {showDmEdit
                ? isAz
                  ? 'DM Redaktəsini Gizlət'
                  : 'Hide DM Editor'
                : isAz
                  ? 'DM: Görəvi & Qızılı Dəyiş'
                  : 'DM: Edit Quest & Gold'}
            </span>
          </button>

          {showDmEdit && (
            <div className="wf-dm-inline-form">
              <input
                type="text"
                className="settings-text-input"
                value={editTitle}
                onChange={(e) => setEditTitle(e.target.value)}
                placeholder={isAz ? 'Görəv başlığı' : 'Quest title'}
              />
              <div className="wf-dm-inline-row">
                <label className="wf-dm-small-field">
                  <span>{isAz ? 'Qızıl:' : 'Gold:'}</span>
                  <input
                    type="number"
                    min={0}
                    max={9999}
                    className="settings-text-input"
                    value={editGold}
                    onChange={(e) => setEditGold(e.target.value)}
                  />
                </label>
                <label className="wf-dm-small-field" style={{ flex: 1.4 }}>
                  <span>{isAz ? 'Ödül:' : 'Item:'}</span>
                  <select
                    className="settings-text-input"
                    value={editItemId}
                    onChange={(e) => setEditItemId(e.target.value)}
                  >
                    {REWARD_ITEM_CATALOG.map((it) => (
                      <option key={it.id} value={it.id}>
                        {it.emoji} {isAz ? it.nameAz : it.nameEn}
                      </option>
                    ))}
                  </select>
                </label>
              </div>
              <button
                type="button"
                className="wf-action-btn-primary"
                style={{ width: '100%', justifyContent: 'center' }}
                onClick={handleSaveDmEdit}
              >
                {isAz ? 'DM Dəyişikliyini Tətbiq Et' : 'Apply DM Override'}
              </button>
            </div>
          )}
        </div>
      )}

      {/* Primary Quest Action Buttons */}
      <div className="wf-npc-dialog-actions">
        {isCompleted ? (
          <div className="wf-quest-done-banner">
            <CheckCircle2 size={15} />
            <span>{isAz ? 'Bu görəv tamamlanıb və ödül alınıb!' : 'Quest completed & reward claimed!'}</span>
          </div>
        ) : !isActive ? (
          <button
            type="button"
            className="wf-action-btn-primary"
            style={{ flex: 1, justifyContent: 'center' }}
            onClick={() => {
              playSfx('click');
              onAccept(npc.id);
            }}
            data-testid="wf-accept-quest-btn"
          >
            <ScrollText size={14} />
            <span>{isAz ? 'Görəvi Qəbul Et' : 'Accept Quest'}</span>
          </button>
        ) : isReady ? (
          <button
            type="button"
            className="wf-action-btn-primary is-claim"
            style={{ flex: 1, justifyContent: 'center' }}
            onClick={() => {
              playSfx('click');
              onComplete(npc);
            }}
            data-testid="wf-complete-quest-btn"
          >
            <Coins size={14} />
            <span>
              {isAz
                ? `Təhvil Ver & +${eff.goldReward} Qızıl Al`
                : `Turn In & Claim +${eff.goldReward} Gold`}
            </span>
          </button>
        ) : (
          <>
            <button
              type="button"
              className="wf-action-btn-secondary"
              style={{ flex: 1, justifyContent: 'center' }}
              onClick={() => {
                playSfx('click');
                onTravelToTarget(npc.quest.targetX, npc.quest.targetZ);
                onClose();
              }}
            >
              <Navigation size={13} />
              <span>{isAz ? 'Hədəfə Yönəl' : 'Go to Target'}</span>
            </button>
            {economy.dmModeEnabled && (
              <button
                type="button"
                className="wf-action-btn-primary"
                onClick={() => {
                  playSfx('click');
                  onComplete(npc);
                }}
                title={isAz ? 'DM səlahiyyəti ilə dərhal tamamla' : 'DM instant complete'}
                data-testid="wf-dm-complete-quest-btn"
              >
                <Crown size={13} />
                <span>{isAz ? 'DM Tamamla' : 'DM Finish'}</span>
              </button>
            )}
          </>
        )}
      </div>
    </div>
  );
}

interface DmEconomyPanelProps {
  isAz: boolean;
  economy: DmEconomyState;
  progress: PlayerQuestProgressState;
  npcs: readonly WorldNpcSpec[];
  autoSpawnNpcOnDmBuild: boolean;
  onToggleAutoSpawnNpc: () => void;
  onChangeEconomy: (patch: Partial<DmEconomyState>) => void;
  onAdjustGold: (delta: number) => void;
  onFocusNpc: (npc: WorldNpcSpec) => void;
  onOpenNpcDialog: (npc: WorldNpcSpec) => void;
  onClose: () => void;
}

export function DmEconomyPanel({
  isAz,
  economy,
  progress,
  npcs,
  autoSpawnNpcOnDmBuild,
  onToggleAutoSpawnNpc,
  onChangeEconomy,
  onAdjustGold,
  onFocusNpc,
  onOpenNpcDialog,
  onClose,
}: DmEconomyPanelProps) {
  return (
    <aside className="wf-dm-economy-panel" data-testid="wf-dm-economy-panel">
      <div className="wf-npc-dialog-head">
        <div>
          <span className="wf-npc-role-tag">
            <Crown size={11} style={{ display: 'inline', marginRight: 4, verticalAlign: -1 }} />
            {isAz ? 'DM İQTİSADİYYAT & NPC İDARƏSİ' : 'DM ECONOMY & NPC CONTROL'}
          </span>
          <h3>{isAz ? 'Qızıl & Görəv Nəzarəti' : 'Gold & Quest Control'}</h3>
        </div>
        <button type="button" className="wf-icon-btn" onClick={onClose} aria-label="Close">
          <X size={14} />
        </button>
      </div>

      {/* Global Gold Multiplier */}
      <div className="wf-section">
        <div className="wf-econ-row-between">
          <span className="wf-label">
            <Coins size={12} /> {isAz ? 'Dünya Qızıl Əmsalı' : 'World Gold Multiplier'}
          </span>
          <strong className="wf-econ-val" data-testid="wf-gold-mult-value">
            {economy.goldMultiplier.toFixed(2)}×
          </strong>
        </div>
        <input
          type="range"
          min={0.5}
          max={3.0}
          step={0.25}
          value={economy.goldMultiplier}
          onChange={(e) => onChangeEconomy({ goldMultiplier: Number(e.target.value) })}
          className="wf-range"
        />
        <div className="wf-chip-grid" style={{ gridTemplateColumns: 'repeat(4, 1fr)' }}>
          {[0.5, 1.0, 2.0, 3.0].map((mult) => (
            <button
              key={mult}
              type="button"
              className={`settings-chip ${Math.abs(economy.goldMultiplier - mult) < 0.01 ? 'is-active' : ''}`}
              onClick={() => {
                playSfx('click');
                onChangeEconomy({ goldMultiplier: mult });
              }}
              data-testid={`wf-gold-mult-${mult}`}
            >
              {mult}×
            </button>
          ))}
        </div>
      </div>

      {/* Live DM Gold Grants / Deductions */}
      <div className="wf-section">
        <div className="wf-econ-row-between">
          <span className="wf-label">
            <Sparkles size={12} /> {isAz ? 'Oyunçunun Qızılı (Canlı)' : 'Player Gold (Live)'}
          </span>
          <strong className="wf-econ-val" data-testid="wf-dm-player-gold">
            🪙 {progress.gold}
          </strong>
        </div>
        <div className="wf-chip-grid" style={{ gridTemplateColumns: 'repeat(3, 1fr)' }}>
          <button
            type="button"
            className="settings-chip is-active"
            onClick={() => {
              playSfx('click');
              onAdjustGold(50);
            }}
            data-testid="wf-dm-grant-50"
          >
            +50 🪙
          </button>
          <button
            type="button"
            className="settings-chip is-active"
            onClick={() => {
              playSfx('click');
              onAdjustGold(250);
            }}
            data-testid="wf-dm-grant-250"
          >
            +250 🪙
          </button>
          <button
            type="button"
            className="settings-chip"
            onClick={() => {
              playSfx('click');
              onAdjustGold(-50);
            }}
          >
            −50 🪙
          </button>
        </div>
      </div>

      {/* Auto-NPC Toggle for DM Placed Buildings */}
      <div className="wf-section">
        <button
          type="button"
          className={`settings-chip ${autoSpawnNpcOnDmBuild ? 'is-active' : ''}`}
          style={{ width: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6 }}
          onClick={onToggleAutoSpawnNpc}
        >
          <UserPlus size={13} />
          <span>
            {autoSpawnNpcOnDmBuild
              ? isAz
                ? 'DM Binası → Avtomatik NPC + Görəv: AÇIQ'
                : 'DM Building → Auto NPC + Quest: ON'
              : isAz
                ? 'DM Binası → Avtomatik NPC: QAPALI'
                : 'DM Building → Auto NPC: OFF'}
          </span>
        </button>
      </div>

      {/* Active World NPC Roster */}
      <div className="wf-section">
        <span className="wf-label">
          <Compass size={12} />{' '}
          {isAz ? `Dünyadakı Seed NPC-lər (${npcs.length})` : `Active Seed NPCs (${npcs.length})`}
        </span>
        <div className="wf-npc-roster">
          {npcs.map((npc) => {
            const eff = computeEffectiveQuest(npc.quest, economy);
            const done = progress.completedQuestNpcIds.includes(npc.id);
            const active = progress.activeQuestNpcIds.includes(npc.id);
            return (
              <div key={npc.id} className={`wf-npc-roster-row ${done ? 'is-done' : ''}`}>
                <div className="wf-npc-roster-info">
                  <strong>
                    {npc.name} {done ? '✓' : active ? '•' : '!'}
                  </strong>
                  <span>
                    {isAz ? npc.roleAz : npc.roleEn} · 🪙 {eff.goldReward}
                  </span>
                </div>
                <div className="wf-npc-roster-btns">
                  <button
                    type="button"
                    className="wf-mini-btn"
                    onClick={() => onFocusNpc(npc)}
                    title={isAz ? 'Kameranı NPC-yə yönəlt' : 'Focus NPC'}
                  >
                    <MapPin size={12} />
                  </button>
                  <button
                    type="button"
                    className="wf-mini-btn is-gold"
                    onClick={() => onOpenNpcDialog(npc)}
                    data-testid={`wf-open-npc-${npc.id}`}
                  >
                    {isAz ? 'Aç' : 'Open'}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </aside>
  );
}
