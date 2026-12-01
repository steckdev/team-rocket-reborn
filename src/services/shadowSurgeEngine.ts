import { CapturedPokemon } from '../types';

export type ShadowStage = 0 | 1 | 2 | 3;

export interface ShadowStageMeta {
  stage: ShadowStage;
  badge: string;
  shortLabel: string;
  atkMult: number;
  surgeGainMult: number;
  startSurgeBonus: number;
  shieldPierce: number;
  nextCostShards: number | null;
  nextCpBoost: number;
  humanityCost: number;
}

export const SHADOW_STAGE_META: Record<ShadowStage, ShadowStageMeta> = {
  0: {
    stage: 0,
    badge: '',
    shortLabel: 'Normal',
    atkMult: 1.0,
    surgeGainMult: 1.0,
    startSurgeBonus: 0,
    shieldPierce: 0,
    nextCostShards: 1,
    nextCpBoost: 45,
    humanityCost: 4
  },
  1: {
    stage: 1,
    badge: '🌑 Shadow I',
    shortLabel: 'Shadow I',
    atkMult: 1.18,
    surgeGainMult: 1.45,
    startSurgeBonus: 15,
    shieldPierce: 0.15,
    nextCostShards: 2,
    nextCpBoost: 65,
    humanityCost: 6
  },
  2: {
    stage: 2,
    badge: '🌑 Shadow II',
    shortLabel: 'Shadow II',
    atkMult: 1.28,
    surgeGainMult: 1.8,
    startSurgeBonus: 30,
    shieldPierce: 0.25,
    nextCostShards: 3,
    nextCpBoost: 90,
    humanityCost: 8
  },
  3: {
    stage: 3,
    badge: '🟣 Apex Shadow',
    shortLabel: 'Apex Shadow',
    atkMult: 1.4,
    surgeGainMult: 2.2,
    startSurgeBonus: 50,
    shieldPierce: 0.4,
    nextCostShards: null,
    nextCpBoost: 0,
    humanityCost: 0
  }
};

export function getShadowStage(mon: Pick<CapturedPokemon, 'shadowStage' | 'isShadowBoosted' | 'dexNr'>): ShadowStage {
  if (typeof mon.shadowStage === 'number') {
    return Math.max(0, Math.min(3, mon.shadowStage)) as ShadowStage;
  }
  if (mon.dexNr === 1500) return 3;
  return mon.isShadowBoosted ? 1 : 0;
}

export function getShadowMeta(mon: Pick<CapturedPokemon, 'shadowStage' | 'isShadowBoosted' | 'dexNr'>): ShadowStageMeta {
  return SHADOW_STAGE_META[getShadowStage(mon)];
}

/**
 * High World Darkness or unleashing Shadow Surge in battle can attune a newly snagged Pokémon
 * directly to Shadow I upon capture!
 */
export function rollSnagShadowStage(worldDarknessIndex: number, usedShadowSurge: boolean): ShadowStage {
  const chance = (usedShadowSurge ? 0.42 : 0) + (worldDarknessIndex >= 40 ? 0.25 : 0.08);
  return Math.random() < chance ? 1 : 0;
}
