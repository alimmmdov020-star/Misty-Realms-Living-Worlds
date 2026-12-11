import * as THREE from 'three';
import {
  CustomDieDefinition,
  CustomPercentageCheck,
  DiceRollRecord,
  DieShapeKind,
  TabletopCharacter,
} from './types';
import { calculateFinalDiceStat } from './rulesEngine';

export interface RollExecutionContext {
  die: CustomDieDefinition;
  roller: TabletopCharacter;
  rollerRole: 'dm' | 'player';
  isSecretDmRoll: boolean;
  allNodeModifiers: import('./types').StatModifier[];
  forcedNaturalRoll?: number; // Allows DM / testing lab to simulate exact Crit / 3x20 streaks!
}

export function inferDieShape(sides: number): DieShapeKind {
  if (sides <= 4) return 'd4';
  if (sides === 6) return 'd6';
  if (sides === 8) return 'd8';
  if (sides === 10) return 'd10';
  if (sides === 12) return 'd12';
  if (sides === 20) return 'd20';
  if (sides === 100) return 'd100';
  return 'custom-n';
}

export function executeCustomDieRoll(ctx: RollExecutionContext): DiceRollRecord {
  const { die, roller, rollerRole, isSecretDmRoll, allNodeModifiers, forcedNaturalRoll } = ctx;
  const safeSides = Math.max(2, Math.floor(die.sides));
  const naturalRoll =
    forcedNaturalRoll !== undefined
      ? Math.max(1, Math.min(safeSides, forcedNaturalRoll))
      : Math.floor(Math.random() * safeSides) + 1;

  let statBonus = 0;
  if (die.statBonusCode) {
    const finalStat = calculateFinalDiceStat(roller, die.statBonusCode, allNodeModifiers);
    // Standard TTRPG modifier scaling from dynamic stat
    statBonus = Math.floor((finalStat - 10) / 2);
  }

  const total = naturalRoll + statBonus + die.flatModifier;
  const isCritSuccess = naturalRoll === safeSides;
  const isCritFail = naturalRoll === 1;

  return {
    id: `roll-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    timestamp: Date.now(),
    rollerName: rollerRole === 'dm' ? 'Master DM' : roller.name,
    rollerRole,
    dieId: die.id,
    dieName: die.name.en,
    sides: safeSides,
    naturalRoll,
    statCode: die.statBonusCode,
    statBonus,
    flatModifier: die.flatModifier,
    total,
    isSecretDmRoll,
    isCritSuccess,
    isCritFail,
    triggeredReactions: [],
  };
}

/**
 * Misty Realms Custom % Check (d100):
 * - ROLL_UNDER_STAT: uses SANITY directly (0..100) OR classic stat * 5 clamped to 5..95
 * - ROLL_PERCENT: uses fixedThreshold
 */
export function executePercentageCheck(
  check: CustomPercentageCheck,
  roller: TabletopCharacter,
  rollerRole: 'dm' | 'player',
  allNodeModifiers: import('./types').StatModifier[],
  forcedRoll?: number
): DiceRollRecord {
  const naturalRoll =
    forcedRoll !== undefined ? Math.max(1, Math.min(100, forcedRoll)) : Math.floor(Math.random() * 100) + 1;

  let threshold = check.fixedThreshold ?? 50;
  if (check.mode === 'ROLL_UNDER_STAT' && check.linkedStatCode) {
    if (check.linkedStatCode === 'SANITY') {
      threshold = Math.max(5, Math.min(95, roller.sanity));
    } else {
      const statVal = calculateFinalDiceStat(roller, check.linkedStatCode, allNodeModifiers);
      threshold = Math.max(5, Math.min(95, statVal * 5));
    }
  }

  const passed = naturalRoll <= threshold;

  return {
    id: `pct-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    timestamp: Date.now(),
    rollerName: rollerRole === 'dm' ? 'Master DM' : roller.name,
    rollerRole,
    dieId: check.id,
    dieName: check.name.en,
    sides: 100,
    naturalRoll,
    statCode: check.linkedStatCode,
    statBonus: 0,
    flatModifier: 0,
    total: naturalRoll,
    isSecretDmRoll: check.isDmOnly,
    isCritSuccess: naturalRoll <= 5,
    isCritFail: naturalRoll >= 96,
    isPercentCheck: true,
    percentThreshold: threshold,
    percentPassed: passed,
    triggeredReactions: [],
  };
}

/**
 * Renders a crisp procedural 3D die face texture combining:
 * - optional user-uploaded image (e.g., Gemini rune/obsidian/crystal texture!)
 * - beveled gold/arcane border
 * - crisp displayed roll value in the center
 */
export function buildProceduralDieTexture(
  die: CustomDieDefinition,
  displayNumber: number | string,
  loadedImage?: HTMLImageElement | null
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  // Base metallic gradient
  const grad = ctx.createRadialGradient(256, 256, 30, 256, 256, 320);
  grad.addColorStop(0, die.accentColor);
  grad.addColorStop(0.55, die.baseColor);
  grad.addColorStop(1, '#0c0908');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  // If user applied a custom face image, draw it cleanly blended across the face!
  if (loadedImage) {
    ctx.save();
    ctx.globalAlpha = 0.88;
    ctx.drawImage(loadedImage, 0, 0, 512, 512);
    ctx.restore();

    // Subtle dark center vignette so the rolled face number always pops with high contrast
    const vig = ctx.createRadialGradient(256, 256, 32, 256, 256, 230);
    vig.addColorStop(0, 'rgba(10, 7, 6, 0.58)');
    vig.addColorStop(0.7, 'rgba(10, 7, 6, 0.12)');
    vig.addColorStop(1, 'rgba(10, 7, 6, 0.45)');
    ctx.fillStyle = vig;
    ctx.fillRect(0, 0, 512, 512);
  }

  // Ornate geometric bevel frame
  ctx.strokeStyle = die.accentColor;
  ctx.lineWidth = 18;
  ctx.strokeRect(22, 22, 468, 468);
  ctx.lineWidth = 4;
  ctx.strokeRect(46, 46, 420, 420);

  // Arcane corner diamonds
  ctx.fillStyle = die.accentColor;
  for (const [cx, cy] of [
    [64, 64],
    [448, 64],
    [64, 448],
    [448, 448],
  ]) {
    ctx.beginPath();
    ctx.moveTo(cx, cy - 12);
    ctx.lineTo(cx + 12, cy);
    ctx.lineTo(cx, cy + 12);
    ctx.lineTo(cx - 12, cy);
    ctx.closePath();
    ctx.fill();
  }

  // Crisp centered roll number
  ctx.shadowColor = 'rgba(0, 0, 0, 0.9)';
  ctx.shadowBlur = 18;
  ctx.fillStyle = die.numberColor;
  ctx.font = 'bold 175px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(String(displayNumber), 256, 265);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}
