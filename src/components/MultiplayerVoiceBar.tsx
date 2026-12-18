import { useState } from 'react';
import {
  Armchair,
  Copy,
  Crown,
  Dices,
  Hand,
  LogOut,
  Mic,
  MicOff,
  PersonStanding,
  Radio,
  Users,
  X,
} from 'lucide-react';
import { useLandingStore } from '../store/useLandingStore';
import { useGameEngineStore } from '../store/useGameEngineStore';
import {
  parseLiveDiceSpec,
  useMultiplayerRoomStore,
  type RoomParticipant,
} from '../store/useMultiplayerRoomStore';

const AVATAR_CHOICES: Array<{ id: RoomParticipant['avatarId']; az: string; en: string }> = [
  { id: 'dwarf-warrior', az: 'Cücə Döyüşçü', en: 'Dwarf Warrior' },
  { id: 'fryingpan-adventurer', az: 'Tavalı Səyyah', en: 'Skillet Adventurer' },
  { id: 'jolly-elf-archer', az: 'Şən Elf Oxçu', en: 'Jolly Elf Archer' },
  { id: 'starcloak-wizard', az: 'Ulduzlu Sehrbaz', en: 'Starcloak Wizard' },
];

export function MultiplayerVoiceBar() {
  const language = useLandingStore((s) => s.language);
  const isAz = language === 'az';
  const activeRoleView = useGameEngineStore((s) => s.activeRoleView);
  const setActiveRoleView = useGameEngineStore((s) => s.setActiveRoleView);
  const rollDie = useGameEngineStore((s) => s.rollDie);
  const customDice = useGameEngineStore((s) => s.customDice);

  const roomId = useMultiplayerRoomStore((s) => s.roomId);
  const localPosture = useMultiplayerRoomStore((s) => s.localPosture);
  const localAvatarId = useMultiplayerRoomStore((s) => s.localAvatarId);
  const micEnabled = useMultiplayerRoomStore((s) => s.micEnabled);
  const micError = useMultiplayerRoomStore((s) => s.micError);
  const isSpeaking = useMultiplayerRoomStore((s) => s.isSpeaking);
  const voiceLevel = useMultiplayerRoomStore((s) => s.voiceLevel);
  const participants = useMultiplayerRoomStore((s) => s.participants);
  const pendingRequest = useMultiplayerRoomStore((s) => s.pendingRequest);

  const createRoom = useMultiplayerRoomStore((s) => s.createRoom);
  const joinRoom = useMultiplayerRoomStore((s) => s.joinRoom);
  const leaveRoom = useMultiplayerRoomStore((s) => s.leaveRoom);
  const setLocalRole = useMultiplayerRoomStore((s) => s.setLocalRole);
  const setLocalAvatar = useMultiplayerRoomStore((s) => s.setLocalAvatar);
  const togglePosture = useMultiplayerRoomStore((s) => s.togglePosture);
  const triggerGesture = useMultiplayerRoomStore((s) => s.triggerGesture);
  const toggleMic = useMultiplayerRoomStore((s) => s.toggleMic);
  const sendRollRequest = useMultiplayerRoomStore((s) => s.sendRollRequest);
  const dismissRollRequest = useMultiplayerRoomStore((s) => s.dismissRollRequest);
  const broadcastRoll = useMultiplayerRoomStore((s) => s.broadcastRoll);

  const [openModal, setOpenModal] = useState<'room' | 'request' | null>(null);
  const [nameInput, setNameInput] = useState('');
  const [codeInput, setCodeInput] = useState('');
  const [reqDice, setReqDice] = useState('d20');
  const [reqDc, setReqDc] = useState(14);
  const [reqReason, setReqReason] = useState('');
  const [copied, setCopied] = useState(false);

  const onlineList = Object.values(participants);

  const handleCopyCode = async () => {
    if (!roomId) return;
    try {
      await navigator.clipboard.writeText(roomId);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1600);
    } catch {
      // ignore clipboard errors
    }
  };

  const handleAnswerRollRequest = () => {
    if (!pendingRequest) return;
    const spec = parseLiveDiceSpec(pendingRequest.diceLabel);
    const matchingDie = customDice.find((d) => d.sides === spec.sides) ?? customDice[0];
    const record = matchingDie ? rollDie(matchingDie.id, { isSecret: false, lang: language }) : null;
    const rolled = record?.total ?? Math.floor(Math.random() * spec.sides) + 1;
    broadcastRoll({
      sides: spec.sides,
      results: [rolled],
      total: rolled,
      isSecret: false,
      checkLabel: `${pendingRequest.reason} (DC ${pendingRequest.dc})`,
    });
    triggerGesture('throw');
    dismissRollRequest();
  };

  return (
    <>
      {/* Main Compact Multiplayer + Voice + Character Control Pill (Top-Left under navbar) */}
      <div
        style={{
          position: 'fixed',
          top: 64,
          left: 16,
          zIndex: 38,
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          gap: 6,
          padding: '6px 10px',
          borderRadius: 12,
          background: 'rgba(18, 13, 10, 0.86)',
          border: '1px solid rgba(212, 168, 75, 0.36)',
          color: '#f3e7d3',
          boxShadow: '0 8px 24px rgba(0,0,0,0.45)',
          backdropFilter: 'blur(10px)',
          fontSize: 12,
        }}
      >
        {/* Room Button / Live Room Code */}
        {roomId ? (
          <>
            <span
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 5,
                padding: '4px 8px',
                borderRadius: 8,
                background: 'rgba(34, 197, 94, 0.16)',
                border: '1px solid rgba(34, 197, 94, 0.45)',
                color: '#86efac',
                fontWeight: 700,
                fontFamily: 'monospace',
              }}
            >
              <Radio size={12} />
              {roomId}
            </span>
            <button
              type="button"
              onClick={handleCopyCode}
              title={isAz ? 'Otaq kodunu kopyala' : 'Copy room code'}
              style={pillBtn}
            >
              <Copy size={12} />
              {copied ? (isAz ? 'OK' : 'Copied') : `${onlineList.length}`}
            </button>
            <button
              type="button"
              onClick={leaveRoom}
              title={isAz ? 'Otaqdan çıx' : 'Leave room'}
              style={pillBtn}
            >
              <LogOut size={12} />
            </button>
          </>
        ) : (
          <button
            type="button"
            onClick={() => setOpenModal('room')}
            style={{
              ...pillBtn,
              border: '1px solid rgba(212, 168, 75, 0.55)',
              background: 'rgba(212, 168, 75, 0.18)',
              color: '#fde68a',
              fontWeight: 600,
            }}
          >
            <Users size={13} />
            {isAz ? 'Otaq (Multiplayer)' : 'Room (Multiplayer)'}
          </button>
        )}

        {/* Live Voice Chat Mic Button + Speaking Meter */}
        <button
          type="button"
          onClick={() => void toggleMic()}
          title={micError ?? (isAz ? 'Səsli söhbət mikrofonu' : 'Voice chat microphone')}
          style={{
            ...pillBtn,
            border: micEnabled
              ? isSpeaking
                ? '1px solid #4ade80'
                : '1px solid rgba(74, 222, 128, 0.45)'
              : '1px solid rgba(255,255,255,0.14)',
            background: micEnabled ? 'rgba(34, 197, 94, 0.22)' : 'rgba(255,255,255,0.05)',
            color: micEnabled ? '#bbf7d0' : '#d6cbb8',
          }}
        >
          {micEnabled ? <Mic size={13} /> : <MicOff size={13} />}
          <span>{micEnabled ? (isAz ? 'Səs Açıq' : 'Mic Live') : isAz ? 'Mikrofon' : 'Mic Off'}</span>
          {micEnabled && (
            <span
              style={{
                width: 24,
                height: 5,
                borderRadius: 99,
                background: 'rgba(0,0,0,0.45)',
                overflow: 'hidden',
                display: 'inline-block',
              }}
            >
              <span
                style={{
                  display: 'block',
                  height: '100%',
                  width: `${Math.round(voiceLevel * 100)}%`,
                  background: isSpeaking ? '#4ade80' : '#facc15',
                  transition: 'width 60ms linear',
                }}
              />
            </span>
          )}
        </button>

        {/* Main Character Controls: Sit / Stand + Talk Gesture */}
        <button
          type="button"
          onClick={togglePosture}
          title={isAz ? 'Xarakteri oturt / ayağa qaldır' : 'Sit or stand character'}
          style={pillBtn}
        >
          {localPosture === 'seated' ? <Armchair size={13} /> : <PersonStanding size={13} />}
          <span>
            {localPosture === 'seated'
              ? isAz
                ? 'Oturub'
                : 'Seated'
              : isAz
                ? 'Ayaqda'
                : 'Standing'}
          </span>
        </button>

        <button
          type="button"
          onClick={() => triggerGesture('talk')}
          title={isAz ? 'Danışıq jesti' : 'Talk gesture'}
          style={pillBtn}
        >
          <Hand size={13} />
          <span>{isAz ? 'Jest' : 'Gesture'}</span>
        </button>

        {/* DM Roll Request Shortcut */}
        {activeRoleView === 'dm' && (
          <button
            type="button"
            onClick={() => setOpenModal('request')}
            style={{
              ...pillBtn,
              border: '1px solid rgba(168, 85, 247, 0.5)',
              background: 'rgba(139, 92, 246, 0.22)',
              color: '#e9d5ff',
            }}
          >
            <Dices size={13} />
            <span>{isAz ? 'Zər Tələb Et' : 'Request Roll'}</span>
          </button>
        )}
      </div>

      {/* Live DM Roll Request Banner for Players */}
      {pendingRequest && (
        <div
          style={{
            position: 'fixed',
            top: 114,
            left: '50%',
            transform: 'translateX(-50%)',
            zIndex: 55,
            display: 'flex',
            alignItems: 'center',
            gap: 12,
            padding: '10px 16px',
            borderRadius: 14,
            background: 'rgba(22, 14, 34, 0.94)',
            border: '1px solid rgba(192, 132, 252, 0.65)',
            color: '#f5f3ff',
            boxShadow: '0 14px 36px rgba(0,0,0,0.6)',
            backdropFilter: 'blur(12px)',
          }}
        >
          <Crown size={18} color="#facc15" />
          <div>
            <div style={{ fontWeight: 700, fontSize: 13 }}>
              {isAz ? 'DM Zər Tələbi:' : 'DM Roll Request:'} {pendingRequest.reason}
            </div>
            <div style={{ fontSize: 12, opacity: 0.8 }}>
              {pendingRequest.diceLabel.toUpperCase()} · DC {pendingRequest.dc}
            </div>
          </div>
          <button
            type="button"
            onClick={handleAnswerRollRequest}
            style={{
              padding: '6px 14px',
              borderRadius: 9,
              border: '1px solid #fde68a',
              background: 'linear-gradient(135deg, #d4a138, #9a6614)',
              color: '#170f06',
              fontWeight: 700,
              cursor: 'pointer',
              fontSize: 12,
            }}
          >
            🎲 {isAz ? 'Zər At' : 'Roll Now'}
          </button>
          <button type="button" onClick={dismissRollRequest} style={pillBtn} aria-label="Close">
            <X size={13} />
          </button>
        </div>
      )}

      {/* Room Create / Join Modal */}
      {openModal === 'room' && (
        <div style={modalBackdrop} onClick={() => setOpenModal(null)}>
          <div style={modalCard} onClick={(e) => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
              <strong style={{ fontSize: 15, color: '#f5d68a' }}>
                {isAz ? 'Çoxoyunçulu Taverna Otağı' : 'Multiplayer Tavern Room'}
              </strong>
              <button type="button" onClick={() => setOpenModal(null)} style={pillBtn}>
                <X size={14} />
              </button>
            </div>

            <label style={fieldLabel}>{isAz ? 'Adın' : 'Display Name'}</label>
            <input
              style={inputStyle}
              placeholder={isAz ? 'Məs. Əli (DM / Qəhrəman)' : 'e.g. Ali'}
              value={nameInput}
              onChange={(e) => setNameInput(e.target.value)}
            />

            <label style={fieldLabel}>{isAz ? 'Ana Xarakterin' : 'Main Character'}</label>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 6, marginBottom: 12 }}>
              {AVATAR_CHOICES.map((av) => (
                <button
                  key={av.id}
                  type="button"
                  onClick={() => setLocalAvatar(av.id)}
                  style={{
                    ...pillBtn,
                    justifyContent: 'center',
                    padding: '7px 8px',
                    border:
                      localAvatarId === av.id
                        ? '1px solid #f5d68a'
                        : '1px solid rgba(255,255,255,0.12)',
                    background:
                      localAvatarId === av.id
                        ? 'rgba(212, 168, 75, 0.25)'
                        : 'rgba(255,255,255,0.04)',
                  }}
                >
                  {isAz ? av.az : av.en}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => {
                createRoom(nameInput || 'DM Master');
                setActiveRoleView('dm');
                setOpenModal(null);
              }}
              style={{
                width: '100%',
                padding: '9px 12px',
                borderRadius: 9,
                border: '1px solid #f5d68a',
                background: 'linear-gradient(135deg, #c98f2a, #8d5c16)',
                color: '#170f06',
                fontWeight: 700,
                cursor: 'pointer',
                marginBottom: 12,
              }}
            >
              👑 {isAz ? 'DM Olarak Yeni Otaq Aç (MR-XXXX)' : 'Create New Room as DM'}
            </button>

            <label style={fieldLabel}>{isAz ? 'Və ya Otaq Kodu ilə Qoşul' : 'Or Join via Room Code'}</label>
            <div style={{ display: 'flex', gap: 6 }}>
              <input
                style={{ ...inputStyle, marginBottom: 0, flex: 1, textTransform: 'uppercase' }}
                placeholder="MR-XXXX"
                value={codeInput}
                onChange={(e) => setCodeInput(e.target.value)}
              />
              <button
                type="button"
                onClick={() => {
                  if (!codeInput.trim()) return;
                  joinRoom(codeInput, nameInput || 'Qəhrəman', localAvatarId);
                  setActiveRoleView('player');
                  setLocalRole('PLAYER');
                  setOpenModal(null);
                }}
                style={{
                  ...pillBtn,
                  padding: '0 14px',
                  border: '1px solid rgba(96, 165, 250, 0.6)',
                  background: 'rgba(37, 99, 235, 0.3)',
                  color: '#dbeafe',
                  fontWeight: 600,
                }}
              >
                {isAz ? 'Qoşul' : 'Join'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* DM Roll Request Modal */}
      {openModal === 'request' && (
        <div style={modalBackdrop} onClick={() => setOpenModal(null)}>
          <div style={modalCard} onClick={(e) => e.stopPropagation()}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
              <strong style={{ fontSize: 15, color: '#e9d5ff' }}>
                🎲 {isAz ? 'Oyunçulara Zər Tələbi Göndər' : 'Send Roll Request to Party'}
              </strong>
              <button type="button" onClick={() => setOpenModal(null)} style={pillBtn}>
                <X size={14} />
              </button>
            </div>

            <label style={fieldLabel}>{isAz ? 'Zər (d6, d20 və ya d2–d1000)' : 'Die (d6, d20 or d2–d1000)'}</label>
            <input style={inputStyle} value={reqDice} onChange={(e) => setReqDice(e.target.value)} />

            <label style={fieldLabel}>{isAz ? 'Çətinlik (DC)' : 'Difficulty Class (DC)'}</label>
            <input
              type="number"
              style={inputStyle}
              value={reqDc}
              onChange={(e) => setReqDc(Number(e.target.value) || 10)}
            />

            <label style={fieldLabel}>{isAz ? 'Test Adı' : 'Check Name'}</label>
            <input
              style={inputStyle}
              placeholder={isAz ? 'Məs. Qavrama / Güc Testi' : 'e.g. Perception Check'}
              value={reqReason}
              onChange={(e) => setReqReason(e.target.value)}
            />

            <button
              type="button"
              onClick={() => {
                sendRollRequest(reqDice, reqDc, reqReason || (isAz ? 'Qavrama Testi' : 'Perception Check'));
                setOpenModal(null);
              }}
              style={{
                width: '100%',
                padding: '9px 12px',
                borderRadius: 9,
                border: '1px solid #c084fc',
                background: 'rgba(126, 34, 206, 0.55)',
                color: '#fff',
                fontWeight: 700,
                cursor: 'pointer',
              }}
            >
              {isAz ? 'Hamıya Göndər' : 'Broadcast Request'}
            </button>
          </div>
        </div>
      )}
    </>
  );
}

const pillBtn: React.CSSProperties = {
  display: 'inline-flex',
  alignItems: 'center',
  gap: 5,
  padding: '5px 9px',
  borderRadius: 8,
  border: '1px solid rgba(255,255,255,0.14)',
  background: 'rgba(255,255,255,0.05)',
  color: '#f3e7d3',
  cursor: 'pointer',
  fontSize: 12,
};

const modalBackdrop: React.CSSProperties = {
  position: 'fixed',
  inset: 0,
  zIndex: 70,
  background: 'rgba(8, 6, 12, 0.72)',
  backdropFilter: 'blur(6px)',
  display: 'grid',
  placeItems: 'center',
};

const modalCard: React.CSSProperties = {
  width: 'min(380px, 92vw)',
  padding: 18,
  borderRadius: 14,
  background: 'rgba(20, 15, 12, 0.96)',
  border: '1px solid rgba(212, 168, 75, 0.45)',
  color: '#f3e7d3',
  boxShadow: '0 20px 50px rgba(0,0,0,0.65)',
};

const fieldLabel: React.CSSProperties = {
  display: 'block',
  fontSize: 11,
  color: '#cbb896',
  marginBottom: 4,
};

const inputStyle: React.CSSProperties = {
  width: '100%',
  boxSizing: 'border-box',
  padding: '8px 10px',
  borderRadius: 8,
  border: '1px solid rgba(212, 168, 75, 0.3)',
  background: 'rgba(0,0,0,0.45)',
  color: '#fff',
  fontSize: 13,
  marginBottom: 10,
};
