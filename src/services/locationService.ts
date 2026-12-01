import { TRAINER_ARCHETYPES } from '../data/trainersData';
import { getPokemonByDex } from './pokedexService';
import { rollDynamicTrainerSpecies } from './pokemonGrindEngine';
import { ActiveTrainerPokemon, DifficultyTier, TrainerEncounterSpawn, Waypoint } from '../types';

export function getDistanceMeters(lat1: number, lng1: number, lat2: number, lng2: number): number {
  const R = 6371000;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) * Math.cos((lat2 * Math.PI) / 180) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

const TIER_META: Record<DifficultyTier, { color: string; label: string; cpScale: number; hpScale: number }> = {
  1: { color: '#34d399', label: '★☆☆☆☆ Innocent Passerby', cpScale: 0.16, hpScale: 78 },
  2: { color: '#38bdf8', label: '★★☆☆☆ Route Regular', cpScale: 0.28, hpScale: 108 },
  3: { color: '#fbbf24', label: '★★★☆☆ Seasoned Challenger', cpScale: 0.45, hpScale: 145 },
  4: { color: '#c084fc', label: '★★★★☆ League Vigilante', cpScale: 0.66, hpScale: 185 },
  5: { color: '#ef4444', label: '★★★★★ Indigo Elite', cpScale: 0.85, hpScale: 235 }
};

const AFFECTIONATE_NICKNAMES: Record<number, string[]> = {
  10: ['Nibbles', 'Sprout', 'Leafy'],
  12: ['Flutter', 'Sunnywing'],
  13: ['Spike', 'Bean'],
  19: ['Top-1%', 'Whiskers'],
  25: ['Sparky', 'Volt'],
  37: ['Cinnamon', 'Ember'],
  58: ['Sunny', 'Biscuit', 'Barnaby'],
  59: ['Guide-Star', 'Valor'],
  104: ['Koko', 'Little Brave'],
  133: ['Clover', 'Muffin'],
  172: ['Pipsqueak', 'Zappy'],
  175: ['Eggy', 'Shellbell'],
  179: ['Woolly', 'Cloud'],
  216: ['Honeycomb', 'Buttons']
};

const OPEN_DEX_ARCHETYPE_IDS = new Set([
  'everyday_boy_trainer',
  'everyday_girl_trainer',
  'cooltrainer_boy_ryan',
  'cooltrainer_girl_maya'
]);

export function generateTrainerSpawns(
  centerLat: number,
  centerLng: number,
  count: number = 10,
  maxUnlockedTier: DifficultyTier = 2,
  snaggedDex: Record<number, number> = {},
  wantedHeat: number = 0
): TrainerEncounterSpawn[] {
  const tierCap = Math.min(5, maxUnlockedTier + 1) as DifficultyTier;
  const eligible = TRAINER_ARCHETYPES.filter((t) => t.tier <= tierCap && t.id !== 'officer_jenny_patrol');
  const openDexTrainers = eligible.filter((t) => OPEN_DEX_ARCHETYPE_IDS.has(t.id));
  const storyTrainers = eligible.filter((t) => !OPEN_DEX_ARCHETYPE_IDS.has(t.id));
  const jennyArchetype = TRAINER_ARCHETYPES.find((t) => t.id === 'officer_jenny_patrol')!;

  const spawns: TrainerEncounterSpawn[] = [];
  const now = Date.now();

  for (let i = 0; i < count; i++) {
    // Slot 0: If Wanted Heat >= 55, Officer Jenny actively hunts you!
    // Slots 1..4: Everyday Boy & Girl Trainers carrying dynamic full-251 Pokedex targets!
    // Remaining slots: Story/Emotional & Rival archetypes!
    let archetype = eligible[0];
    if (i === 0 && wantedHeat >= 55 && jennyArchetype) {
      archetype = jennyArchetype;
    } else if (i <= 4 && openDexTrainers.length > 0) {
      archetype = openDexTrainers[i % openDexTrainers.length];
    } else if (i === 5) {
      const heartPool = storyTrainers.filter((t) => t.isOnlyPokemon);
      archetype = heartPool[Math.floor(Math.random() * heartPool.length)] || storyTrainers[0];
    } else {
      archetype = storyTrainers[Math.floor(Math.random() * storyTrainers.length)] || eligible[0];
    }

    const meta = TIER_META[archetype.tier];
    const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.45;
    const distMeters = 20 + Math.random() * 76;
    const dLat = (distMeters * Math.cos(angle)) / 111320;
    const dLng = (distMeters * Math.sin(angle)) / (111320 * Math.cos((centerLat * Math.PI) / 180));

    const partyCount = archetype.isOnlyPokemon
      ? 1
      : archetype.partySizeRange[0] +
        Math.floor(Math.random() * (archetype.partySizeRange[1] - archetype.partySizeRange[0] + 1));

    const party: ActiveTrainerPokemon[] = [];
    for (let pIdx = 0; pIdx < partyCount; pIdx++) {
      const isAce = pIdx === partyCount - 1;
      const preferredPool = isAce ? archetype.signaturePoolDex : archetype.supportPoolDex;
      const species = rollDynamicTrainerSpecies(
        isAce ? archetype.tier : (Math.max(1, archetype.tier - 1) as DifficultyTier),
        preferredPool,
        snaggedDex,
        Boolean(archetype.useOpenDexPool)
      );

      const variance = 0.86 + Math.random() * 0.28;
      const cp = Math.max(45, Math.round(species.maxCp * meta.cpScale * variance * (isAce ? 1.12 : 0.88)));
      const maxHp = Math.round(meta.hpScale * (0.85 + species.stats.stamina / 260) * (isAce ? 1.15 : 0.9));
      const isShiny = Math.random() < 0.04;

      const nickList = AFFECTIONATE_NICKNAMES[species.dexNr];
      const nickname =
        archetype.moralWeight === 'heartbreaking' && nickList
          ? nickList[Math.floor(Math.random() * nickList.length)]
          : null;

      party.push({
        dexNr: species.dexNr,
        species,
        nickname,
        cp,
        maxHp,
        isShiny,
        isSignatureAce: isAce,
        bondYearsText: archetype.isOnlyPokemon
          ? 'Lifelong Sole Partner'
          : archetype.useOpenDexPool
          ? 'Route Dex Partner'
          : isAce
          ? 'Lead Ace'
          : 'Support Partner'
      });
    }

    spawns.push({
      id: `tr_${now}_${i}_${Math.random().toString(36).slice(2, 6)}`,
      lat: centerLat + dLat,
      lng: centerLng + dLng,
      archetype,
      party,
      tier: archetype.tier,
      auraColor: meta.color,
      tierLabel: meta.label,
      spawnedAt: now,
      expiresAt: now + 25 * 60 * 1000
    });
  }

  return spawns;
}

export function createEncounterFromArchetype(
  archetypeId: string,
  centerLat: number,
  centerLng: number
): TrainerEncounterSpawn {
  const archetype = TRAINER_ARCHETYPES.find((t) => t.id === archetypeId) || TRAINER_ARCHETYPES[0];
  const meta = TIER_META[archetype.tier];
  const partyCount = archetype.isOnlyPokemon ? 1 : archetype.partySizeRange[1];
  const party: ActiveTrainerPokemon[] = [];

  for (let pIdx = 0; pIdx < partyCount; pIdx++) {
    const isAce = pIdx === partyCount - 1;
    const dexPool = isAce ? archetype.signaturePoolDex : archetype.supportPoolDex;
    const chosenDex = dexPool[Math.floor(Math.random() * dexPool.length)] || 19;
    const species = getPokemonByDex(chosenDex);
    const cp = Math.max(60, Math.round(species.maxCp * meta.cpScale * (isAce ? 1.15 : 0.92)));
    const maxHp = Math.round(meta.hpScale * (0.9 + species.stats.stamina / 250) * (isAce ? 1.18 : 0.92));
    const nickList = AFFECTIONATE_NICKNAMES[chosenDex];

    party.push({
      dexNr: chosenDex,
      species,
      nickname: archetype.moralWeight === 'heartbreaking' && nickList ? nickList[0] : null,
      cp,
      maxHp,
      isShiny: Math.random() < 0.06,
      isSignatureAce: isAce,
      bondYearsText: archetype.isOnlyPokemon ? 'Lifelong Sole Partner' : isAce ? 'Heist Ace' : 'Vanguard Escort'
    });
  }

  return {
    id: `heist_enc_${archetype.id}_${Date.now()}`,
    lat: centerLat,
    lng: centerLng,
    archetype,
    party,
    tier: archetype.tier,
    auraColor: meta.color,
    tierLabel: meta.label,
    spawnedAt: Date.now(),
    expiresAt: nowPlus(30)
  };
}

function nowPlus(mins: number) {
  return Date.now() + mins * 60 * 1000;
}

const GYM_DEFENDERS = [
  { leaderName: 'Warden Brock-Cadet', leaderTitle: 'Pewter Bastion Guard', dexNr: 142 }, // Aerodactyl
  { leaderName: 'Captain Misty-Guard', leaderTitle: 'Cerulean Gym Escort', dexNr: 131 }, // Lapras
  { leaderName: 'Lt. Surge Enforcer', leaderTitle: 'Vermilion Bunker', dexNr: 143 },    // Snorlax
  { leaderName: "Sabrina's Sentinel", leaderTitle: 'Saffron Psychic Ward', dexNr: 65 }, // Alakazam
  { leaderName: 'Dragon Keeper', leaderTitle: 'Indigo Outpost', dexNr: 149 },            // Dragonite
  { leaderName: 'Johto Dark Envoy', leaderTitle: 'Blackthorn Vanguard', dexNr: 248 }     // Tyranitar
];

export function generateWaypoints(centerLat: number, centerLng: number): Waypoint[] {
  const definitions: Array<{
    name: string;
    type: Waypoint['type'];
    icon: string;
    sprite: string;
    color: string;
  }> = [
    {
      name: 'District Pokémon Center',
      type: 'pokecenter_raid',
      icon: '🏥',
      sprite: '/sprites/landmarks/pokecenter.png',
      color: '#fb7185'
    },
    {
      name: 'Hijacked PokéStop Spire',
      type: 'pokestop_hijack',
      icon: '📡',
      sprite: '/sprites/landmarks/pokestop_hijack.png',
      color: '#e11d48'
    },
    {
      name: 'Midnight Ramen Safe-House',
      type: 'safehouse',
      icon: '🍜',
      sprite: '/sprites/landmarks/safehouse.png',
      color: '#f59e0b'
    },
    {
      name: 'Indigo Gym Bastion',
      type: 'gym_bastion',
      icon: '🏰',
      sprite: '/sprites/landmarks/gym_bastion.png',
      color: '#facc15'
    },
    {
      name: 'Eastside Pokémon Center',
      type: 'pokecenter_raid',
      icon: '🏥',
      sprite: '/sprites/landmarks/pokecenter.png',
      color: '#fb7185'
    },
    {
      name: 'Hijacked Route Spire',
      type: 'pokestop_hijack',
      icon: '📡',
      sprite: '/sprites/landmarks/pokestop_hijack.png',
      color: '#e11d48'
    },
    {
      name: 'Fortified League Bastion',
      type: 'gym_bastion',
      icon: '🏰',
      sprite: '/sprites/landmarks/gym_bastion.png',
      color: '#facc15'
    }
  ];

  return definitions.map((def, i) => {
    const angle = (Math.PI * 2 * i) / definitions.length + 0.28;
    const distMeters = 36 + (i % 3) * 22;
    const dLat = (distMeters * Math.cos(angle)) / 111320;
    const dLng = (distMeters * Math.sin(angle)) / (111320 * Math.cos((centerLat * Math.PI) / 180));

    let gymDefender: Waypoint['gymDefender'] | undefined;
    if (def.type === 'gym_bastion') {
      const pick = GYM_DEFENDERS[i % GYM_DEFENDERS.length];
      const sp = getPokemonByDex(pick.dexNr);
      gymDefender = {
        leaderName: pick.leaderName,
        leaderTitle: pick.leaderTitle,
        dexNr: sp.dexNr,
        pokemonName: sp.name,
        cp: Math.round(sp.maxCp * 0.72),
        spriteUrl: sp.spriteUrl
      };
    }

    return {
      id: `wp_${i}_${def.type}`,
      name: def.name,
      type: def.type,
      icon: def.icon,
      sprite: def.sprite,
      color: def.color,
      lat: centerLat + dLat,
      lng: centerLng + dLng,
      cooldownUntil: 0,
      gymDefender
    };
  });
}
