/**
 * Procedural Dark-Fantasy Spell & Trait Illustration Generator.
 * Produces rich, distinct painted canvas data URLs (440x296) for all 20 pure Skill/Trait cards,
 * shared identically by both the 3D held card textures and the 2D Enchanted Card Inspector.
 * Zero external network calls and zero 404s.
 */

export type SkillArtMotif =
  | 'astral-nova'
  | 'mist-step'
  | 'ember-surge'
  | 'frost-chains'
  | 'storm-bolt'
  | 'shadow-veil'
  | 'gravity-well'
  | 'soul-siphon'
  | 'chrono-rewind'
  | 'eclipse-barrage'
  | 'sixth-sense'
  | 'iron-will'
  | 'lucky-ricochet'
  | 'night-owl'
  | 'resonance-flow'
  | 'swift-footwork'
  | 'arcane-ward'
  | 'phantom-parry'
  | 'mirror-decoy'
  | 'fate-thread';

interface MotifPalette {
  bgTop: string;
  bgMid: string;
  bgBot: string;
  primary: string;
  secondary: string;
  glow: string;
}

const MOTIF_PALETTES: Record<SkillArtMotif, MotifPalette> = {
  'astral-nova': {
    bgTop: '#081226',
    bgMid: '#13294b',
    bgBot: '#090d1a',
    primary: '#67e8f9',
    secondary: '#f6c46e',
    glow: '#38bdf8',
  },
  'mist-step': {
    bgTop: '#091a20',
    bgMid: '#143840',
    bgBot: '#081014',
    primary: '#5eead4',
    secondary: '#a5f3fc',
    glow: '#14b8a6',
  },
  'ember-surge': {
    bgTop: '#240b07',
    bgMid: '#591c0b',
    bgBot: '#140705',
    primary: '#fb923c',
    secondary: '#fde047',
    glow: '#f97316',
  },
  'frost-chains': {
    bgTop: '#071526',
    bgMid: '#153a5c',
    bgBot: '#07101c',
    primary: '#93c5fd',
    secondary: '#e0f2fe',
    glow: '#3b82f6',
  },
  'storm-bolt': {
    bgTop: '#120d29',
    bgMid: '#2a1f5c',
    bgBot: '#0b081a',
    primary: '#c4b5fd',
    secondary: '#fef08a',
    glow: '#8b5cf6',
  },
  'shadow-veil': {
    bgTop: '#14091f',
    bgMid: '#2e1045',
    bgBot: '#09050f',
    primary: '#c084fc',
    secondary: '#f0abfc',
    glow: '#9333ea',
  },
  'gravity-well': {
    bgTop: '#180a24',
    bgMid: '#3a1452',
    bgBot: '#0b0612',
    primary: '#e879f9',
    secondary: '#818cf8',
    glow: '#a855f7',
  },
  'soul-siphon': {
    bgTop: '#240912',
    bgMid: '#541328',
    bgBot: '#120509',
    primary: '#fb7185',
    secondary: '#fda4af',
    glow: '#e11d48',
  },
  'chrono-rewind': {
    bgTop: '#1c1408',
    bgMid: '#453112',
    bgBot: '#100b05',
    primary: '#fcd34d',
    secondary: '#67e8f9',
    glow: '#f59e0b',
  },
  'eclipse-barrage': {
    bgTop: '#1a0c18',
    bgMid: '#421629',
    bgBot: '#0e070c',
    primary: '#f9a8d4',
    secondary: '#fbbf24',
    glow: '#ec4899',
  },
  'sixth-sense': {
    bgTop: '#0e1629',
    bgMid: '#1f325c',
    bgBot: '#090d1a',
    primary: '#a5b4fc',
    secondary: '#67e8f9',
    glow: '#6366f1',
  },
  'iron-will': {
    bgTop: '#1c1510',
    bgMid: '#3d2d20',
    bgBot: '#100c08',
    primary: '#f6c46e',
    secondary: '#e2e8f0',
    glow: '#d97706',
  },
  'lucky-ricochet': {
    bgTop: '#1a1506',
    bgMid: '#47360e',
    bgBot: '#0f0c04',
    primary: '#fde047',
    secondary: '#fb923c',
    glow: '#eab308',
  },
  'night-owl': {
    bgTop: '#08141c',
    bgMid: '#132d3d',
    bgBot: '#060c12',
    primary: '#fbbf24',
    secondary: '#7dd3fc',
    glow: '#0284c7',
  },
  'resonance-flow': {
    bgTop: '#081f1c',
    bgMid: '#11473d',
    bgBot: '#061210',
    primary: '#34d399',
    secondary: '#a7f3d0',
    glow: '#10b981',
  },
  'swift-footwork': {
    bgTop: '#0c1d18',
    bgMid: '#1a4235',
    bgBot: '#07120e',
    primary: '#6ee7b7',
    secondary: '#fde68a',
    glow: '#22c55e',
  },
  'arcane-ward': {
    bgTop: '#0a1929',
    bgMid: '#153a5e',
    bgBot: '#07101c',
    primary: '#38bdf8',
    secondary: '#bae6fd',
    glow: '#0ea5e9',
  },
  'phantom-parry': {
    bgTop: '#181424',
    bgMid: '#33294d',
    bgBot: '#0d0a14',
    primary: '#e2e8f0',
    secondary: '#a78bfa',
    glow: '#818cf8',
  },
  'mirror-decoy': {
    bgTop: '#0b1924',
    bgMid: '#1c3e54',
    bgBot: '#070f17',
    primary: '#67e8f9',
    secondary: '#c4b5fd',
    glow: '#06b6d4',
  },
  'fate-thread': {
    bgTop: '#1f1021',
    bgMid: '#471d45',
    bgBot: '#100712',
    primary: '#fde047',
    secondary: '#f0abfc',
    glow: '#d946ef',
  },
};

const artUrlCache = new Map<string, string>();

function seededRand(seed: number): () => number {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

function hashMotif(str: string): number {
  let h = 17;
  for (let i = 0; i < str.length; i++) {
    h = (h * 31 + str.charCodeAt(i)) % 1000003;
  }
  return h;
}

function drawMotifGeometry(
  ctx: CanvasRenderingContext2D,
  motif: SkillArtMotif,
  cx: number,
  cy: number,
  pal: MotifPalette
) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.shadowColor = pal.glow;
  ctx.shadowBlur = 24;

  // Outer arcane rune ring shared lightly across all spell paintings
  ctx.strokeStyle = `${pal.primary}55`;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 0, 98, 0, Math.PI * 2);
  ctx.stroke();

  ctx.setLineDash([6, 8]);
  ctx.strokeStyle = `${pal.secondary}44`;
  ctx.beginPath();
  ctx.arc(0, 0, 114, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);

  switch (motif) {
    case 'astral-nova': {
      // 8-point starburst + orbiting celestial rings
      ctx.strokeStyle = pal.primary;
      ctx.lineWidth = 3;
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        const r = i % 2 === 0 ? 86 : 52;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
        ctx.stroke();
      }
      ctx.fillStyle = pal.secondary;
      ctx.beginPath();
      ctx.arc(0, 0, 22, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = pal.secondary;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.ellipse(0, 0, 92, 32, -0.45, 0, Math.PI * 2);
      ctx.stroke();
      ctx.beginPath();
      ctx.ellipse(0, 0, 92, 32, 0.45, 0, Math.PI * 2);
      ctx.stroke();
      break;
    }
    case 'mist-step': {
      // Swirling vortex ribbons + silhouette stride crescent
      for (let i = 0; i < 4; i++) {
        ctx.strokeStyle = i % 2 === 0 ? pal.primary : pal.secondary;
        ctx.lineWidth = 5 - i * 0.8;
        ctx.beginPath();
        ctx.arc(0, 0, 32 + i * 18, i * 0.7, i * 0.7 + Math.PI * 1.35);
        ctx.stroke();
      }
      ctx.fillStyle = pal.secondary;
      ctx.beginPath();
      ctx.moveTo(-26, 20);
      ctx.quadraticCurveTo(4, -44, 42, -26);
      ctx.quadraticCurveTo(10, -4, -26, 20);
      ctx.fill();
      break;
    }
    case 'ember-surge': {
      // Rising layered flame tongues + glowing ember core
      const drawFlame = (scale: number, color: string) => {
        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.moveTo(0, -88 * scale);
        ctx.bezierCurveTo(52 * scale, -22 * scale, 64 * scale, 40 * scale, 0, 74 * scale);
        ctx.bezierCurveTo(-64 * scale, 40 * scale, -52 * scale, -22 * scale, 0, -88 * scale);
        ctx.fill();
      };
      drawFlame(1.0, pal.glow);
      drawFlame(0.72, pal.primary);
      drawFlame(0.42, pal.secondary);
      break;
    }
    case 'frost-chains': {
      // 6-branch crystalline snowflake sigil
      ctx.strokeStyle = pal.primary;
      ctx.lineWidth = 4;
      for (let i = 0; i < 6; i++) {
        ctx.save();
        ctx.rotate((i * Math.PI) / 3);
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(0, -84);
        ctx.moveTo(0, -44);
        ctx.lineTo(-18, -62);
        ctx.moveTo(0, -44);
        ctx.lineTo(18, -62);
        ctx.stroke();
        ctx.restore();
      }
      ctx.fillStyle = pal.secondary;
      ctx.beginPath();
      ctx.arc(0, 0, 14, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'storm-bolt': {
      // Jagged arcane thunderbolt + crackling arcs
      ctx.fillStyle = pal.secondary;
      ctx.beginPath();
      ctx.moveTo(16, -90);
      ctx.lineTo(-34, -4);
      ctx.lineTo(2, -4);
      ctx.lineTo(-22, 88);
      ctx.lineTo(42, -14);
      ctx.lineTo(4, -14);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = pal.primary;
      ctx.lineWidth = 2.5;
      ctx.stroke();
      break;
    }
    case 'shadow-veil': {
      // Crescent eclipse moon shrouded in drifting shadow tendrils
      ctx.fillStyle = pal.primary;
      ctx.beginPath();
      ctx.arc(0, 0, 62, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = pal.bgMid;
      ctx.beginPath();
      ctx.arc(24, -10, 54, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = pal.secondary;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(-6, 0, 76, Math.PI * 0.65, Math.PI * 1.55);
      ctx.stroke();
      break;
    }
    case 'gravity-well': {
      // Singularity core + concentric warping ellipses
      for (let i = 1; i <= 4; i++) {
        ctx.strokeStyle = i % 2 === 0 ? pal.primary : pal.secondary;
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.ellipse(0, 0, 24 * i, 11 * i, 0.32 * i, 0, Math.PI * 2);
        ctx.stroke();
      }
      ctx.fillStyle = '#07030c';
      ctx.beginPath();
      ctx.arc(0, 0, 26, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = pal.primary;
      ctx.lineWidth = 3.5;
      ctx.stroke();
      break;
    }
    case 'soul-siphon': {
      // Crimson spirit chalice / vortex spiral drawing soul wisps
      ctx.strokeStyle = pal.primary;
      ctx.lineWidth = 3.5;
      for (let arm = 0; arm < 3; arm++) {
        ctx.save();
        ctx.rotate((arm * Math.PI * 2) / 3);
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.bezierCurveTo(42, -26, 76, 18, 86, -42);
        ctx.stroke();
        ctx.restore();
      }
      ctx.fillStyle = pal.secondary;
      ctx.beginPath();
      ctx.moveTo(0, -28);
      ctx.lineTo(22, 0);
      ctx.lineTo(0, 28);
      ctx.lineTo(-22, 0);
      ctx.closePath();
      ctx.fill();
      break;
    }
    case 'chrono-rewind': {
      // Golden arcane hourglass + reversed clock arc
      ctx.strokeStyle = pal.primary;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(-42, -68);
      ctx.lineTo(42, -68);
      ctx.lineTo(0, 0);
      ctx.lineTo(42, 68);
      ctx.lineTo(-42, 68);
      ctx.lineTo(0, 0);
      ctx.closePath();
      ctx.stroke();
      ctx.fillStyle = `${pal.secondary}bb`;
      ctx.beginPath();
      ctx.moveTo(-24, 58);
      ctx.lineTo(24, 58);
      ctx.lineTo(0, 18);
      ctx.closePath();
      ctx.fill();
      break;
    }
    case 'eclipse-barrage': {
      // Fan of 5 luminous star-lances radiating from a solar eclipse
      ctx.fillStyle = '#120810';
      ctx.beginPath();
      ctx.arc(0, 24, 34, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = pal.secondary;
      ctx.lineWidth = 4;
      ctx.stroke();
      for (let i = -2; i <= 2; i++) {
        ctx.save();
        ctx.rotate(i * 0.32);
        ctx.fillStyle = i === 0 ? pal.secondary : pal.primary;
        ctx.beginPath();
        ctx.moveTo(0, -92);
        ctx.lineTo(8, -28);
        ctx.lineTo(0, -14);
        ctx.lineTo(-8, -28);
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }
      break;
    }
    case 'sixth-sense': {
      // All-seeing mystic eye with radiant lashes
      ctx.strokeStyle = pal.primary;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(-82, 0);
      ctx.quadraticCurveTo(0, -56, 82, 0);
      ctx.quadraticCurveTo(0, 56, -82, 0);
      ctx.closePath();
      ctx.stroke();
      ctx.fillStyle = pal.secondary;
      ctx.beginPath();
      ctx.arc(0, 0, 24, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#090d1a';
      ctx.beginPath();
      ctx.arc(0, 0, 10, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'iron-will': {
      // Unbreakable hexagonal bastion crest + anvil crown
      ctx.strokeStyle = pal.primary;
      ctx.lineWidth = 5;
      ctx.beginPath();
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2 - Math.PI / 2;
        const px = Math.cos(a) * 68;
        const py = Math.sin(a) * 74;
        if (i === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.closePath();
      ctx.stroke();
      ctx.fillStyle = pal.secondary;
      ctx.beginPath();
      ctx.moveTo(0, -40);
      ctx.lineTo(28, 0);
      ctx.lineTo(0, 44);
      ctx.lineTo(-28, 0);
      ctx.closePath();
      ctx.fill();
      break;
    }
    case 'lucky-ricochet': {
      // Four-leaf golden fate star + ricochet bounce line
      ctx.strokeStyle = pal.secondary;
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.moveTo(-84, 42);
      ctx.lineTo(-14, -36);
      ctx.lineTo(28, 12);
      ctx.lineTo(84, -56);
      ctx.stroke();
      ctx.fillStyle = pal.primary;
      ctx.beginPath();
      ctx.moveTo(0, -58);
      ctx.quadraticCurveTo(12, -12, 58, 0);
      ctx.quadraticCurveTo(12, 12, 0, 58);
      ctx.quadraticCurveTo(-12, 12, -58, 0);
      ctx.quadraticCurveTo(-12, -12, 0, -58);
      ctx.fill();
      break;
    }
    case 'night-owl': {
      // Twin luminous owl eyes + winged brow crest
      ctx.fillStyle = pal.primary;
      ctx.beginPath();
      ctx.arc(-34, 0, 22, 0, Math.PI * 2);
      ctx.arc(34, 0, 22, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#060c12';
      ctx.beginPath();
      ctx.ellipse(-34, 0, 6, 15, 0, 0, Math.PI * 2);
      ctx.ellipse(34, 0, 6, 15, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = pal.secondary;
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.moveTo(-82, -34);
      ctx.lineTo(-16, -12);
      ctx.lineTo(0, 14);
      ctx.lineTo(16, -12);
      ctx.lineTo(82, -34);
      ctx.stroke();
      break;
    }
    case 'resonance-flow': {
      // Harmonious emerald infinity wave + pulsing nodes
      ctx.strokeStyle = pal.primary;
      ctx.lineWidth = 4.5;
      ctx.beginPath();
      ctx.moveTo(-78, 0);
      ctx.bezierCurveTo(-78, -58, -10, -58, 0, 0);
      ctx.bezierCurveTo(10, 58, 78, 58, 78, 0);
      ctx.bezierCurveTo(78, -58, 10, -58, 0, 0);
      ctx.bezierCurveTo(-10, 58, -78, 58, -78, 0);
      ctx.stroke();
      ctx.fillStyle = pal.secondary;
      ctx.beginPath();
      ctx.arc(0, 0, 13, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'swift-footwork': {
      // Winged wind-chevrons surging forward
      ctx.strokeStyle = pal.primary;
      ctx.lineWidth = 5;
      for (let i = -1; i <= 1; i++) {
        const ox = i * 32;
        ctx.beginPath();
        ctx.moveTo(ox - 24, -44);
        ctx.lineTo(ox + 18, 0);
        ctx.lineTo(ox - 24, 44);
        ctx.stroke();
      }
      ctx.strokeStyle = pal.secondary;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.moveTo(-86, 56);
      ctx.quadraticCurveTo(0, 32, 86, 56);
      ctx.stroke();
      break;
    }
    case 'arcane-ward': {
      // Layered runic aegis dome
      ctx.strokeStyle = pal.primary;
      ctx.lineWidth = 4.5;
      ctx.beginPath();
      ctx.moveTo(0, -76);
      ctx.lineTo(62, -46);
      ctx.quadraticCurveTo(58, 36, 0, 78);
      ctx.quadraticCurveTo(-58, 36, -62, -46);
      ctx.closePath();
      ctx.stroke();
      ctx.fillStyle = `${pal.primary}30`;
      ctx.fill();
      ctx.strokeStyle = pal.secondary;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(0, -4, 30, 0, Math.PI * 2);
      ctx.stroke();
      break;
    }
    case 'phantom-parry': {
      // Crossed kinetic deflection arcs with bright spark
      ctx.strokeStyle = pal.primary;
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(-18, 0, 62, -Math.PI * 0.42, Math.PI * 0.42);
      ctx.stroke();
      ctx.strokeStyle = pal.secondary;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(-72, -52);
      ctx.lineTo(44, 20);
      ctx.lineTo(78, -56);
      ctx.stroke();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(44, 20, 11, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
    case 'mirror-decoy': {
      // Three cascading prismatic glass silhouettes
      for (let i = -1; i <= 1; i++) {
        ctx.save();
        ctx.translate(i * 38, Math.abs(i) * 10);
        ctx.strokeStyle = i === 0 ? pal.primary : `${pal.secondary}99`;
        ctx.lineWidth = i === 0 ? 4 : 2.5;
        ctx.beginPath();
        ctx.moveTo(0, -64);
        ctx.lineTo(28, 0);
        ctx.lineTo(0, 64);
        ctx.lineTo(-28, 0);
        ctx.closePath();
        ctx.stroke();
        ctx.restore();
      }
      break;
    }
    case 'fate-thread': {
      // Golden destiny threads weaving through a central spindle
      ctx.strokeStyle = pal.primary;
      ctx.lineWidth = 3;
      for (let i = -2; i <= 2; i++) {
        ctx.beginPath();
        ctx.moveTo(-92, i * 24);
        ctx.bezierCurveTo(-24, -i * 34, 24, i * 34, 92, -i * 24);
        ctx.stroke();
      }
      ctx.fillStyle = pal.secondary;
      ctx.beginPath();
      ctx.arc(0, 0, 17, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
  }

  ctx.restore();
}

/**
 * Generates (and caches) a unique, dark-fantasy painted spell artwork data URL for any skill motif.
 * Safe in non-DOM test environments (returns fallback string if `document` is unavailable).
 */
export function getSkillArtworkDataUrl(motif: SkillArtMotif): string {
  const cached = artUrlCache.get(motif);
  if (cached) return cached;

  if (typeof document === 'undefined') {
    return './art/tome_astral_pact.jpg';
  }

  const pal = MOTIF_PALETTES[motif] ?? MOTIF_PALETTES['astral-nova'];
  const W = 440;
  const H = 296;
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');
  if (!ctx) return './art/tome_astral_pact.jpg';

  // Atmospheric gradient backdrop
  const bg = ctx.createLinearGradient(0, 0, W, H);
  bg.addColorStop(0, pal.bgTop);
  bg.addColorStop(0.5, pal.bgMid);
  bg.addColorStop(1, pal.bgBot);
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // Central luminous aura bloom
  const aura = ctx.createRadialGradient(W * 0.5, H * 0.48, 10, W * 0.5, H * 0.48, 175);
  aura.addColorStop(0, `${pal.glow}75`);
  aura.addColorStop(0.52, `${pal.primary}22`);
  aura.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = aura;
  ctx.fillRect(0, 0, W, H);

  // Deterministic ambient starlight / embers
  const rand = seededRand(hashMotif(motif));
  for (let i = 0; i < 42; i++) {
    const x = rand() * W;
    const y = rand() * H;
    const r = 0.8 + rand() * 2.2;
    ctx.fillStyle = i % 3 === 0 ? `${pal.secondary}cc` : `${pal.primary}88`;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Painted spell emblem
  drawMotifGeometry(ctx, motif, W * 0.5, H * 0.48, pal);

  // Corner arcane vignette
  const vig = ctx.createRadialGradient(W * 0.5, H * 0.5, 95, W * 0.5, H * 0.5, 250);
  vig.addColorStop(0, 'rgba(0,0,0,0)');
  vig.addColorStop(1, 'rgba(6,4,8,0.68)');
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, W, H);

  const dataUrl = canvas.toDataURL('image/png');
  artUrlCache.set(motif, dataUrl);
  return dataUrl;
}
