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

const ANIMATED_GEN5_BASE =
  'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/versions/generation-v/black-white/animated';

/**
 * Returns official multi-frame animated battle sprite URLs for Kanto & Johto (#001–#251),
 * supporting both front-facing enemy sprites and back-facing Rocket Squad sprites!
 * Falls back cleanly to high-res static artwork for special entries like #1500 Armored Mewtwo.
 */
export function getAnimatedPokemonSpriteUrl(
  species: PokemonSpecies,
  options: { isShiny?: boolean; isBack?: boolean; pauseMotion?: boolean } = {}
): string {
  const { isShiny = false, isBack = false, pauseMotion = false } = options;
  if (pauseMotion || species.dexNr < 1 || species.dexNr > 251) {
    return isShiny ? species.shinyUrl : species.spriteUrl;
  }
  if (isBack) {
    return isShiny
      ? `${ANIMATED_GEN5_BASE}/back/shiny/${species.dexNr}.gif`
      : `${ANIMATED_GEN5_BASE}/back/${species.dexNr}.gif`;
  }
  return isShiny
    ? `${ANIMATED_GEN5_BASE}/shiny/${species.dexNr}.gif`
    : `${ANIMATED_GEN5_BASE}/${species.dexNr}.gif`;
}

const SPRITE_SHEET_MAP: Record<string, string> = {
  '/sprites/operatives/viper.png': '/sprites/sheets/operative_viper_4f.png',
  '/sprites/operatives/bruiser.png': '/sprites/sheets/operative_bruiser_4f.png',
  '/sprites/operatives/domino.png': '/sprites/sheets/operative_domino_4f.png',
  '/sprites/operatives/rook.png': '/sprites/sheets/operative_rook_4f.png',
  '/sprites/operatives/rocket_grunt_meowth.png': '/sprites/sheets/operative_rocket_grunt_meowth_4f.png',
  '/sprites/disguises/trenchcoat_mustache.png': '/sprites/sheets/disguise_trenchcoat_mustache_4f.png',
  '/sprites/disguises/hollow_bush.png': '/sprites/sheets/disguise_hollow_bush_4f.png',
  '/sprites/disguises/nurse_joy_scrubs.png': '/sprites/sheets/disguise_nurse_joy_scrubs_4f.png',
  '/sprites/disguises/ramen_vendor.png': '/sprites/sheets/disguise_ramen_vendor_4f.png',
  '/sprites/disguises/officer_jenny_hat.png': '/sprites/sheets/disguise_officer_jenny_hat_4f.png',
  '/sprites/disguises/silph_vip_suit.png': '/sprites/sheets/disguise_silph_vip_suit_4f.png',
  '/sprites/disguises/crimson_eclipse_coat.png': '/sprites/sheets/disguise_crimson_eclipse_coat_4f.png',
  '/sprites/trainers/real_officer_jenny.png': '/sprites/sheets/trainer_real_officer_jenny_4f.png',
  '/sprites/trainers/real_nurse_joy.png': '/sprites/sheets/trainer_real_nurse_joy_4f.png',
  '/sprites/trainers/boy_trainer.png': '/sprites/sheets/trainer_boy_trainer_4f.png',
  '/sprites/trainers/girl_trainer.png': '/sprites/sheets/trainer_girl_trainer_4f.png'
};

export function getSpriteSheetForAsset(spritePath: string): string | null {
  return SPRITE_SHEET_MAP[spritePath] || null;
}

export function getSnagSequenceSheet(ballItemId: string): string {
  if (ballItemId === 'snag_ball_phantom') return '/sprites/sheets/snag_sequence_phantom_6f.png';
  if (ballItemId === 'snag_ball_ultra') return '/sprites/sheets/snag_sequence_ultra_6f.png';
  return '/sprites/sheets/snag_sequence_mk1_6f.png';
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
