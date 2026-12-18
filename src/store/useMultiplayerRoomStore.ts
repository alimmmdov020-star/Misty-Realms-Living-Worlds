import { create } from 'zustand';

export type RoomRole = 'DM' | 'PLAYER';
export type CharacterPosture = 'seated' | 'standing';
export type CharacterGesture = 'idle' | 'talk' | 'throw';

export interface LiveDiceSpec {
  diceType: 'd4' | 'd6' | 'd8' | 'd10' | 'd12' | 'd20' | 'd100' | 'CUSTOM';
  sides: number;
  label: string;
}

const STANDARD_DICE: Readonly<Record<number, LiveDiceSpec['diceType']>> = {
  4: 'd4',
  6: 'd6',
  8: 'd8',
  10: 'd10',
  12: 'd12',
  20: 'd20',
  100: 'd100',
};

/**
 * Misty Realms `LiveDiceProtocol` (ported directly from Misty-Realms):
 * Supports standard d4..d100 and CUSTOM d2..d1000, count 1..20, modifier -999..+999.
 */
export function parseLiveDiceSpec(raw: string | number): LiveDiceSpec {
  const num =
    typeof raw === 'number'
      ? Math.round(raw)
      : Number(String(raw).trim().toLowerCase().replace(/^d/, ''));
  const sides = Number.isFinite(num) ? Math.min(1000, Math.max(2, num)) : 20;
  const std = STANDARD_DICE[sides];
  return {
    diceType: std ?? 'CUSTOM',
    sides,
    label: `d${sides}`,
  };
}

export interface RoomParticipant {
  uid: string;
  displayName: string;
  role: RoomRole;
  avatarId: 'dm-dice-master' | 'dwarf-warrior' | 'fryingpan-adventurer' | 'jolly-elf-archer' | 'starcloak-wizard';
  posture: CharacterPosture;
  gesture: CharacterGesture;
  online: boolean;
  isSpeaking: boolean;
  voiceLevel: number;
  lastSeen: number;
}

export interface RoomDiceRollEvent {
  rollId: string;
  roomId: string;
  rollerUid: string;
  rollerName: string;
  spec: LiveDiceSpec;
  count: number;
  modifier: number;
  results: number[];
  total: number;
  isSecret: boolean;
  checkLabel: string;
  createdAt: number;
}

export interface DmRollRequest {
  requestId: string;
  targetUid: 'ALL' | string;
  diceLabel: string;
  dc: number;
  reason: string;
  createdAt: number;
}

type SyncPacket =
  | { kind: 'PRESENCE'; roomId: string; participant: RoomParticipant }
  | { kind: 'LEAVE'; roomId: string; uid: string }
  | { kind: 'ROLL'; roomId: string; roll: RoomDiceRollEvent }
  | { kind: 'ROLL_REQUEST'; roomId: string; req: DmRollRequest }
  | { kind: 'CLEAR_REQUEST'; roomId: string; requestId: string };

interface MultiplayerRoomStore {
  roomId: string | null;
  roomName: string;
  passwordProtected: boolean;
  wsServerUrl: string;
  connectionState: 'offline' | 'local-sync' | 'online';

  localUid: string;
  localName: string;
  localRole: RoomRole;
  localAvatarId: RoomParticipant['avatarId'];
  localPosture: CharacterPosture;
  localGesture: CharacterGesture;

  micEnabled: boolean;
  micError: string | null;
  isSpeaking: boolean;
  voiceLevel: number;

  participants: Record<string, RoomParticipant>;
  recentRolls: RoomDiceRollEvent[];
  pendingRequest: DmRollRequest | null;

  createRoom: (dmName: string, roomName?: string) => string;
  joinRoom: (roomId: string, playerName: string, avatarId?: RoomParticipant['avatarId']) => void;
  leaveRoom: () => void;
  setLocalRole: (role: RoomRole) => void;
  setLocalAvatar: (avatarId: RoomParticipant['avatarId']) => void;
  togglePosture: () => void;
  triggerGesture: (gesture: CharacterGesture) => void;
  broadcastRoll: (params: {
    sides: number;
    count?: number;
    modifier?: number;
    results: number[];
    total: number;
    isSecret: boolean;
    checkLabel?: string;
  }) => void;
  sendRollRequest: (diceLabel: string, dc: number, reason: string, targetUid?: 'ALL' | string) => void;
  dismissRollRequest: () => void;
  toggleMic: () => Promise<void>;
  stopMic: () => void;
}

function makeRoomCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let out = 'MR-';
  for (let i = 0; i < 4; i++) out += chars[Math.floor(Math.random() * chars.length)];
  return out;
}

function makeUid(): string {
  return `u-${Math.random().toString(36).slice(2, 9)}`;
}

let channel: BroadcastChannel | null = null;
let micStream: MediaStream | null = null;
let audioCtx: AudioContext | null = null;
let meterRaf = 0;
let gestureTimer: number | null = null;

function sendPacket(pkt: SyncPacket): void {
  if (channel) {
    try {
      channel.postMessage(pkt);
    } catch {
      // ignore closed channel
    }
  }
}

function buildSelfParticipant(s: MultiplayerRoomStore): RoomParticipant {
  return {
    uid: s.localUid,
    displayName: s.localName,
    role: s.localRole,
    avatarId: s.localAvatarId,
    posture: s.localPosture,
    gesture: s.localGesture,
    online: true,
    isSpeaking: s.isSpeaking,
    voiceLevel: s.voiceLevel,
    lastSeen: Date.now(),
  };
}

export const useMultiplayerRoomStore = create<MultiplayerRoomStore>((set, get) => {
  const attachChannel = (roomId: string) => {
    if (channel) {
      try {
        channel.close();
      } catch {
        // ignore
      }
      channel = null;
    }
    if (typeof window === 'undefined' || typeof BroadcastChannel === 'undefined') return;
    channel = new BroadcastChannel(`misty-realms-room:${roomId}`);
    channel.onmessage = (ev: MessageEvent<SyncPacket>) => {
      const msg = ev.data;
      if (!msg || msg.roomId !== get().roomId) return;
      if (msg.kind === 'PRESENCE') {
        set((s) => ({
          participants: { ...s.participants, [msg.participant.uid]: msg.participant },
        }));
      } else if (msg.kind === 'LEAVE') {
        set((s) => {
          const next = { ...s.participants };
          delete next[msg.uid];
          return { participants: next };
        });
      } else if (msg.kind === 'ROLL') {
        set((s) => ({
          recentRolls: [msg.roll, ...s.recentRolls].slice(0, 20),
        }));
      } else if (msg.kind === 'ROLL_REQUEST') {
        set({ pendingRequest: msg.req });
      } else if (msg.kind === 'CLEAR_REQUEST') {
        set((s) => (s.pendingRequest?.requestId === msg.requestId ? { pendingRequest: null } : s));
      }
    };
  };

  const broadcastSelf = () => {
    const s = get();
    if (!s.roomId) return;
    const self = buildSelfParticipant(s);
    set((prev) => ({ participants: { ...prev.participants, [self.uid]: self } }));
    sendPacket({ kind: 'PRESENCE', roomId: s.roomId, participant: self });
  };

  return {
    roomId: null,
    roomName: 'Misty Tavern Session',
    passwordProtected: false,
    wsServerUrl: '',
    connectionState: 'offline',

    localUid: makeUid(),
    localName: 'DM Master',
    localRole: 'DM',
    localAvatarId: 'dm-dice-master',
    localPosture: 'seated',
    localGesture: 'idle',

    micEnabled: false,
    micError: null,
    isSpeaking: false,
    voiceLevel: 0,

    participants: {},
    recentRolls: [],
    pendingRequest: null,

    createRoom: (dmName, roomName) => {
      const code = makeRoomCode();
      const cleanName = dmName.trim() || 'DM Master';
      set({
        roomId: code,
        roomName: roomName?.trim() || 'Misty Tavern Room',
        connectionState: 'local-sync',
        localName: cleanName,
        localRole: 'DM',
        localAvatarId: 'dm-dice-master',
        localPosture: 'seated',
        participants: {},
        recentRolls: [],
        pendingRequest: null,
      });
      attachChannel(code);
      broadcastSelf();
      return code;
    },

    joinRoom: (rawCode, playerName, avatarId = 'dwarf-warrior') => {
      const code = rawCode.trim().toUpperCase();
      if (!code) return;
      const cleanName = playerName.trim() || 'Adventurer';
      set({
        roomId: code,
        connectionState: 'local-sync',
        localName: cleanName,
        localRole: 'PLAYER',
        localAvatarId: avatarId,
        localPosture: 'seated',
      });
      attachChannel(code);
      broadcastSelf();
    },

    leaveRoom: () => {
      const s = get();
      if (s.roomId) sendPacket({ kind: 'LEAVE', roomId: s.roomId, uid: s.localUid });
      if (channel) {
        channel.close();
        channel = null;
      }
      set({ roomId: null, connectionState: 'offline', participants: {}, pendingRequest: null });
    },

    setLocalRole: (role) => {
      set({
        localRole: role,
        localAvatarId: role === 'DM' ? 'dm-dice-master' : get().localAvatarId === 'dm-dice-master' ? 'dwarf-warrior' : get().localAvatarId,
      });
      broadcastSelf();
    },

    setLocalAvatar: (avatarId) => {
      set({ localAvatarId: avatarId });
      broadcastSelf();
    },

    togglePosture: () => {
      set((s) => ({ localPosture: s.localPosture === 'seated' ? 'standing' : 'seated' }));
      broadcastSelf();
    },

    triggerGesture: (gesture) => {
      set({ localGesture: gesture });
      broadcastSelf();
      if (gestureTimer !== null) window.clearTimeout(gestureTimer);
      if (gesture !== 'idle') {
        gestureTimer = window.setTimeout(() => {
          set({ localGesture: 'idle' });
          broadcastSelf();
        }, 2600);
      }
    },

    broadcastRoll: ({ sides, count = 1, modifier = 0, results, total, isSecret, checkLabel = '' }) => {
      const s = get();
      const spec = parseLiveDiceSpec(sides);
      const roll: RoomDiceRollEvent = {
        rollId: `r-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        roomId: s.roomId ?? 'SOLO',
        rollerUid: s.localUid,
        rollerName: s.localName,
        spec,
        count: Math.min(20, Math.max(1, count)),
        modifier: Math.min(999, Math.max(-999, modifier)),
        results,
        total,
        isSecret,
        checkLabel,
        createdAt: Date.now(),
      };
      set((prev) => ({ recentRolls: [roll, ...prev.recentRolls].slice(0, 20) }));
      if (s.roomId) sendPacket({ kind: 'ROLL', roomId: s.roomId, roll });
    },

    sendRollRequest: (diceLabel, dc, reason, targetUid = 'ALL') => {
      const s = get();
      const spec = parseLiveDiceSpec(diceLabel);
      const req: DmRollRequest = {
        requestId: `req-${Date.now()}`,
        targetUid,
        diceLabel: spec.label,
        dc,
        reason: reason.trim() || 'Skill Check',
        createdAt: Date.now(),
      };
      set({ pendingRequest: req });
      if (s.roomId) sendPacket({ kind: 'ROLL_REQUEST', roomId: s.roomId, req });
    },

    dismissRollRequest: () => {
      const s = get();
      const id = s.pendingRequest?.requestId;
      set({ pendingRequest: null });
      if (s.roomId && id) sendPacket({ kind: 'CLEAR_REQUEST', roomId: s.roomId, requestId: id });
    },

    toggleMic: async () => {
      if (get().micEnabled) {
        get().stopMic();
        return;
      }
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        micStream = stream;
        const ctx = new AudioContext();
        audioCtx = ctx;
        const src = ctx.createMediaStreamSource(stream);
        const analyser = ctx.createAnalyser();
        analyser.fftSize = 256;
        src.connect(analyser);
        const data = new Uint8Array(analyser.frequencyBinCount);

        set({ micEnabled: true, micError: null });
        let lastBroadcast = 0;

        const tick = () => {
          if (!micStream) return;
          analyser.getByteTimeDomainData(data);
          let sum = 0;
          for (let i = 0; i < data.length; i++) {
            const v = (data[i] - 128) / 128;
            sum += v * v;
          }
          const rms = Math.sqrt(sum / data.length);
          const level = Math.min(1, rms * 5.2);
          const speaking = level > 0.08;
          set({ voiceLevel: level, isSpeaking: speaking });

          const now = performance.now();
          if (now - lastBroadcast > 160) {
            lastBroadcast = now;
            broadcastSelf();
          }
          meterRaf = requestAnimationFrame(tick);
        };
        meterRaf = requestAnimationFrame(tick);
      } catch {
        set({
          micEnabled: false,
          micError: 'Mikrofon icazəsi verilmədi / Mic permission denied',
          isSpeaking: false,
          voiceLevel: 0,
        });
      }
    },

    stopMic: () => {
      if (meterRaf) cancelAnimationFrame(meterRaf);
      meterRaf = 0;
      if (micStream) {
        micStream.getTracks().forEach((t) => t.stop());
        micStream = null;
      }
      if (audioCtx) {
        void audioCtx.close();
        audioCtx = null;
      }
      set({ micEnabled: false, isSpeaking: false, voiceLevel: 0 });
      broadcastSelf();
    },
  };
});
