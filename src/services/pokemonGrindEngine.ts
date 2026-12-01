import { ROCKET_POKEDEX, getPokemonByDex } from './pokedexService';
import { DifficultyTier, PokemonSpecies } from '../types';

// Identify all species that are evolved forms of another species
const EVOLVED_DEX_SET = new Set<number>();
const STAGE_2_DEX_SET = new Set<number>();

for (const sp of ROCKET_POKEDEX) {
  for (const ev of sp.evolutions) {
    EVOLVED_DEX_SET.add(ev.toDexNr);
    const midSp = ROCKET_POKEDEX.find((p) => p.dexNr === ev.toDexNr);
    if (midSp) {
      for (const ev2 of midSp.evolutions) {
        STAGE_2_DEX_SET.add(ev2.toDexNr);
      }
    }
  }
}

// Categorize every single one of the 251 Kanto + Johto Pokemon into Tiers 1..5 so 100% of the Pokedex is obtainable!
export const TIER_SPECIES_POOLS: Record<DifficultyTier, number[]> = {
  1: [],
  2: [],
  3: [],
  4: [],
  5: []
};

for (const sp of ROCKET_POKEDEX) {
  if (sp.dexNr === 1500) continue; // Armored Mewtwo is Vault-Zero Act VI Boss reward

  if (sp.isLegendaryOrMythical || sp.maxCp >= 3350) {
    TIER_SPECIES_POOLS[5].push(sp.dexNr);
  } else if (STAGE_2_DEX_SET.has(sp.dexNr) || sp.maxCp >= 2650) {
    TIER_SPECIES_POOLS[4].push(sp.dexNr);
    if (sp.maxCp >= 2950) TIER_SPECIES_POOLS[5].push(sp.dexNr);
  } else if (EVOLVED_DEX_SET.has(sp.dexNr) || sp.maxCp >= 1950) {
    TIER_SPECIES_POOLS[3].push(sp.dexNr);
    if (sp.maxCp < 2250) TIER_SPECIES_POOLS[2].push(sp.dexNr);
  } else if (sp.maxCp >= 1250) {
    TIER_SPECIES_POOLS[2].push(sp.dexNr);
    TIER_SPECIES_POOLS[1].push(sp.dexNr);
  } else {
    TIER_SPECIES_POOLS[1].push(sp.dexNr);
  }
}

/**
 * Selects a tier-appropriate Pokemon, giving a weighted boost to Unsnagged Pokedex targets
 * when spawning everyday Boy Trainers, Girl Trainers, and Cooltrainers so players can steadily
 * hunt and complete all 251 Kanto + Johto entries with satisfying Pokemon GO-style discovery!
 */
export function rollDynamicTrainerSpecies(
  tier: DifficultyTier,
  preferredPool: number[],
  snaggedDex: Record<number, number>,
  useFullTierDexPool: boolean
): PokemonSpecies {
  const fullPool = TIER_SPECIES_POOLS[tier] || TIER_SPECIES_POOLS[1];
  const candidatePool = useFullTierDexPool ? fullPool : preferredPool.length > 0 ? preferredPool : fullPool;

  const unsnaggedInPool = candidatePool.filter((dex) => !snaggedDex[dex]);

  // 58% chance on open-pool Boy/Girl Trainers to surface a brand-new Unsnagged Pokedex target!
  if (useFullTierDexPool && unsnaggedInPool.length > 0 && Math.random() < 0.58) {
    const pick = unsnaggedInPool[Math.floor(Math.random() * unsnaggedInPool.length)];
    return getPokemonByDex(pick);
  }

  const pick = candidatePool[Math.floor(Math.random() * candidatePool.length)] || 19;
  return getPokemonByDex(pick);
}

/**
 * Calculates scaled Power-Up cost (Pokemon GO grind friction: low-CP cheap, high-CP requires credits + candy!)
 */
export function getPowerUpCost(cp: number): { credits: number; candy: number } {
  const credits = Math.max(55, Math.round(45 + cp / 28));
  const candy = cp >= 2200 ? 3 : cp >= 1200 ? 2 : 1;
  return { credits, candy };
}

/**
 * Calculates calibrated single-player Evolution Candy cost (12 Candy for Stage 1, 35 Candy for Stage 2 Apex)
 */
export function getCalibratedEvolutionCandy(rawApiCandies: number): number {
  if (rawApiCandies >= 100) return 35;
  if (rawApiCandies >= 50) return 18;
  return 12;
}
