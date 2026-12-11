import {
  AchievementDef,
  CharacterExpression,
  DiceRollRecord,
  ReactionToast,
  TriggerEventType,
  TriggerRule,
} from './types';

export interface TriggerEvaluationContext {
  eventType: TriggerEventType;
  roll?: DiceRollRecord;
  consecutiveMaxRolls: number;
  consecutiveNatOnes: number;
  unlockedNodeCount: number;
  mapPlacedCount: number;
  firedOneShotRuleIds: string[];
  achievements: AchievementDef[];
  language: 'en' | 'az';
}

export interface TriggerEvaluationOutput {
  newlyFiredRuleIds: string[];
  unlockedAchievementIds: string[];
  currencyDelta: number;
  sanityDelta: number;
  abilityPointsDelta: number;
  expressionOverride?: CharacterExpression;
  toasts: ReactionToast[];
  triggeredLabels: string[];
}

export function evaluateTriggers(
  rules: TriggerRule[],
  ctx: TriggerEvaluationContext
): TriggerEvaluationOutput {
  const out: TriggerEvaluationOutput = {
    newlyFiredRuleIds: [],
    unlockedAchievementIds: [],
    currencyDelta: 0,
    sanityDelta: 0,
    abilityPointsDelta: 0,
    toasts: [],
    triggeredLabels: [],
  };

  for (const rule of rules) {
    if (rule.eventType !== ctx.eventType) continue;
    if (rule.oneShot && ctx.firedOneShotRuleIds.includes(rule.id)) continue;

    const c = rule.condition;
    let matched = false;

    switch (c.kind) {
      case 'CONSECUTIVE_MAX_ROLLS':
        if (ctx.roll && (!c.minSides || ctx.roll.sides >= c.minSides)) {
          matched = ctx.consecutiveMaxRolls >= c.threshold;
        }
        break;
      case 'CONSECUTIVE_NAT_ONES':
        matched = ctx.consecutiveNatOnes >= c.threshold;
        break;
      case 'EXACT_NATURAL_ROLL':
        if (ctx.roll && (!c.minSides || ctx.roll.sides >= c.minSides)) {
          matched = ctx.roll.naturalRoll === c.threshold;
        }
        break;
      case 'PERCENT_FAIL':
        matched = Boolean(ctx.roll?.isPercentCheck && ctx.roll.percentPassed === false);
        break;
      case 'SECRET_ROLL_MADE':
        matched = Boolean(ctx.roll?.isSecretDmRoll);
        break;
      case 'NODES_UNLOCKED_AT_LEAST':
        matched = ctx.unlockedNodeCount >= c.threshold;
        break;
      case 'MAP_PLACED_COUNT':
        matched = ctx.mapPlacedCount >= c.threshold;
        break;
    }

    if (!matched) continue;

    out.newlyFiredRuleIds.push(rule.id);
    out.triggeredLabels.push(rule.name[ctx.language]);

    for (const action of rule.actions) {
      if (action.kind === 'UNLOCK_ACHIEVEMENT' && action.achievementId) {
        const ach = ctx.achievements.find((a) => a.id === action.achievementId);
        if (ach && !ach.unlockedAt) {
          out.unlockedAchievementIds.push(ach.id);
          out.toasts.push({
            id: `toast-${Date.now()}-${ach.id}`,
            title: ach.title[ctx.language],
            subtitle: ach.description[ctx.language],
            rarity: ach.rarity,
            icon: ach.badgeIcon,
          });
        }
      } else if (action.kind === 'MODIFY_CURRENCY' && action.amount) {
        out.currencyDelta += action.amount;
      } else if (action.kind === 'MODIFY_SANITY' && action.amount) {
        out.sanityDelta += action.amount;
      } else if (action.kind === 'GRANT_ABILITY_POINT' && action.amount) {
        out.abilityPointsDelta += action.amount;
      } else if (action.kind === 'SET_EXPRESSION' && action.expression) {
        out.expressionOverride = action.expression;
      }
    }
  }

  return out;
}
