import rawPokedex from '../data/rocketPokedex.json';
import { PokemonSpecies } from '../types';

export const ROCKET_POKEDEX: PokemonSpecies[] = rawPokedex as PokemonSpecies[];

const DEX_MAP = new Map<number, PokemonSpecies>();
for (const sp of ROCKET_POKEDEX) {
  DEX_MAP.set(sp.dexNr, sp);
}

export function getPokemonByDex(dexNr: number): PokemonSpecies {
  return DEX_MAP.get(dexNr) || ROCKET_POKEDEX[0];
}

// Type effectiveness matrix (Pokemon GO style multipliers: 1.6x super effective, 0.625x resisted)
const TYPE_CHART: Record<string, { superEffective: string[]; resistedBy: string[] }> = {
  Normal: { superEffective: [], resistedBy: ['Rock', 'Steel', 'Ghost'] },
  Fire: { superEffective: ['Grass', 'Ice', 'Bug', 'Steel'], resistedBy: ['Fire', 'Water', 'Rock', 'Dragon'] },
  Water: { superEffective: ['Fire', 'Ground', 'Rock'], resistedBy: ['Water', 'Grass', 'Dragon'] },
  Grass: { superEffective: ['Water', 'Ground', 'Rock'], resistedBy: ['Fire', 'Grass', 'Poison', 'Flying', 'Bug', 'Dragon', 'Steel'] },
  Electric: { superEffective: ['Water', 'Flying'], resistedBy: ['Electric', 'Grass', 'Dragon', 'Ground'] },
  Ice: { superEffective: ['Grass', 'Ground', 'Flying', 'Dragon'], resistedBy: ['Fire', 'Water', 'Ice', 'Steel'] },
  Fighting: { superEffective: ['Normal', 'Ice', 'Rock', 'Dark', 'Steel'], resistedBy: ['Poison', 'Flying', 'Psychic', 'Bug', 'Fairy', 'Ghost'] },
  Poison: { superEffective: ['Grass', 'Fairy'], resistedBy: ['Poison', 'Ground', 'Rock', 'Ghost', 'Steel'] },
  Ground: { superEffective: ['Fire', 'Electric', 'Poison', 'Rock', 'Steel'], resistedBy: ['Grass', 'Bug', 'Flying'] },
  Flying: { superEffective: ['Grass', 'Fighting', 'Bug'], resistedBy: ['Electric', 'Rock', 'Steel'] },
  Psychic: { superEffective: ['Fighting', 'Poison'], resistedBy: ['Psychic', 'Steel', 'Dark'] },
  Bug: { superEffective: ['Grass', 'Psychic', 'Dark'], resistedBy: ['Fire', 'Fighting', 'Poison', 'Flying', 'Ghost', 'Steel', 'Fairy'] },
  Rock: { superEffective: ['Fire', 'Ice', 'Flying', 'Bug'], resistedBy: ['Fighting', 'Ground', 'Steel'] },
  Ghost: { superEffective: ['Psychic', 'Ghost'], resistedBy: ['Dark', 'Normal'] },
  Dragon: { superEffective: ['Dragon'], resistedBy: ['Steel', 'Fairy'] },
  Dark: { superEffective: ['Psychic', 'Ghost'], resistedBy: ['Fighting', 'Dark', 'Fairy'] },
  Steel: { superEffective: ['Ice', 'Rock', 'Fairy'], resistedBy: ['Fire', 'Water', 'Electric', 'Steel'] },
  Fairy: { superEffective: ['Fighting', 'Dragon', 'Dark'], resistedBy: ['Fire', 'Poison', 'Steel'] }
};

export function getTypeEffectiveness(moveType: string, defenderPrimary: string, defenderSecondary?: string | null): {
  multiplier: number;
  label: 'SUPER EFFECTIVE!' | 'Not very effective...' | null;
} {
  const chart = TYPE_CHART[moveType];
  if (!chart) return { multiplier: 1.0, label: null };

  let mult = 1.0;
  for (const def of [defenderPrimary, defenderSecondary].filter(Boolean) as string[]) {
    if (chart.superEffective.includes(def)) mult *= 1.45;
    if (chart.resistedBy.includes(def)) mult *= 0.68;
  }

  if (mult >= 1.35) return { multiplier: mult, label: 'SUPER EFFECTIVE!' };
  if (mult <= 0.75) return { multiplier: mult, label: 'Not very effective...' };
  return { multiplier: mult, label: null };
}

export const TYPE_COLORS: Record<string, string> = {
  Normal: '#94a3b8',
  Fire: '#f97316',
  Water: '#38bdf8',
  Grass: '#22c55e',
  Electric: '#facc15',
  Ice: '#67e8f9',
  Fighting: '#ef4444',
  Poison: '#c084fc',
  Ground: '#d97706',
  Flying: '#818cf8',
  Psychic: '#f472b6',
  Bug: '#84cc16',
  Rock: '#a8a29e',
  Ghost: '#a855f7',
  Dragon: '#6366f1',
  Dark: '#64748b',
  Steel: '#cbd5e1',
  Fairy: '#f9a8d4'
};
