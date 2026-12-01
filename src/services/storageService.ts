import { OPERATIVES } from '../data/operativesData';
import { getPokemonByDex } from './pokedexService';
import { CapturedPokemon, GameState, MissionQuest, TrainerEncounterSpawn } from '../types';

const STORAGE_KEY = 'team_rocket_reborn_save_v1';
const SPAWNS_KEY = 'team_rocket_reborn_spawns_v1';

export function createStarterPartner(operativeId: string): CapturedPokemon {
  const op = OPERATIVES.find((o) => o.id === operativeId) || OPERATIVES[0];
  const sp = getPokemonByDex(op.starterDexNr);
  return {
    instanceId: `starter_${op.starterDexNr}_${Date.now()}`,
    dexNr: sp.dexNr,
    nickname: op.starterNickname,
    cp: Math.max(320, Math.round(sp.maxCp * 0.28)),
    isShiny: false,
    emotionalState: 'starter_partner',
    isShadowBoosted: false,
    trustLevel: 3,
    trustXP: 40,
    capturedAt: Date.now(),
    originStory: {
      trainerName: 'Rocket Quartermaster',
      trainerClass: 'Sub-Level B4 Induction',
      wasOnlyPokemon: false,
      moralWeight: 'neutral',
      note: `Issued to ${op.codename} on Day 1. Tired of blasting off—ready to conquer Kanto together!`
    },
    quickMoveId: sp.quickMoves[0]?.id || 'TACKLE_FAST',
    chargedMoveId: sp.chargedMoves[0]?.id || 'STRUGGLE',
    timesFed: 1,
    timesTrained: 1,
    kmWalked: 0,
    isSquadMember: true,
    isFavorite: true
  };
}

export const INITIAL_QUESTS: MissionQuest[] = [
  {
    id: 'q_disguise_ambush',
    title: 'Master of Disguise',
    desc: 'Ambush 2 Traveling Trainers while wearing an effective Disguise',
    target: 2,
    current: 0,
    reward: { rocket_credits: 200, snag_ball_mk1: 3 },
    claimed: false,
    alignmentTag: 'comedy'
  },
  {
    id: 'q_first_snag',
    title: 'Project Snag-Run',
    desc: 'Capture 2 Pokémon from defeated Trainers using Snag-Balls',
    target: 2,
    current: 0,
    reward: { shadow_shards: 3, snag_ball_ultra: 2 },
    claimed: false,
    alignmentTag: 'shadow'
  },
  {
    id: 'q_moral_conscience',
    title: 'Even Bad Guys Have Standards',
    desc: 'Spare or show Secret Mercy to 2 Trainers with their Only Pokémon',
    target: 2,
    current: 0,
    reward: { rocket_ramen: 3, rocket_credits: 250 },
    claimed: false,
    alignmentTag: 'heart'
  },
  {
    id: 'q_hijack_stops',
    title: 'Siphon the Grid',
    desc: 'Hijack 3 local PokéStops or Safe-Houses on the map',
    target: 3,
    current: 0,
    reward: { snag_energy: 30, silph_chip: 2 },
    claimed: false
  },
  {
    id: 'q_pokecenter_mischief',
    title: 'Pokémon Center Mischief',
    desc: 'Raid or prank 1 Pokémon Center under Officer Jenny\'s nose',
    target: 1,
    current: 0,
    reward: { rocket_credits: 320, snag_ball_phantom: 1, shadow_shards: 2 },
    claimed: false,
    alignmentTag: 'comedy'
  }
];

export function createInitialGameState(): GameState {
  const starter = createStarterPartner('viper_cassidy');
  return {
    operativeId: 'viper_cassidy',
    hasChosenOperative: false,
    partnerInstanceId: starter.instanceId,
    squadInstanceIds: [starter.instanceId],
    equippedDisguiseId: 'trenchcoat_mustache',
    unlockedDisguiseIds: ['trenchcoat_mustache'],
    customMottoLine1: 'Prepare for trouble—the punchlines are DONE!',
    customMottoLine2: 'Team Rocket Reborn just eclipsed the sun!',
    activeExecutiveId: 'jessie_james',
    completedSagaChapters: [],
    completedHeists: [],
    giovanniFavor: 0,
    humanityScore: 55,
    worldDarknessIndex: 12,
    wantedHeat: 0,
    totalKmWalked: 0,
    buddyKmProgress: 0,
    lastDailyReset: new Date().toDateString(),
    inventory: {
      snag_energy: 65,
      rocket_credits: 280,
      shadow_shards: 2,
      snag_ball_mk1: 6,
      snag_ball_ultra: 2,
      snag_ball_phantom: 1,
      smoke_bomb: 2,
      shadow_amp: 1,
      hyper_potion: 3,
      rocket_ramen: 3,
      scrap_coil: 3,
      silph_chip: 1
    },
    candiesByDex: { [starter.dexNr]: 15 },
    hideoutRoster: [starter],
    seenDex: { [starter.dexNr]: 1 },
    snaggedDex: { [starter.dexNr]: 1 },
    attemptedSpawns: {},
    activeLureUntil: null,
    workbenches: [
      { id: 'wb_1', recipeId: null, startedAt: null, finishesAt: null, isReady: false },
      { id: 'wb_2', recipeId: null, startedAt: null, finishesAt: null, isReady: false }
    ],
    gymsRaidedToday: 0,
    lastRaidDate: new Date().toDateString(),
    moralHistory: [],
    stats: {
      trainersDefeated: 0,
      pokemonSnagged: 0,
      onlyPokemonSnagged: 0,
      trainersSpared: 0,
      secretMerciesGiven: 0,
      pokestopsHijacked: 0,
      disguiseAmbushes: 0,
      dramaticMottosRecited: 0,
      gymsRaided: 0,
      pokecentersRaided: 0,
      duplicatesDispatched: 0,
      gadgetsCrafted: 0,
      pokemonReturnedToOwners: 0,
      kmWalked: 0
    },
    quests: INITIAL_QUESTS,
    settings: {
      soundEnabled: true,
      driveMode: false,
      useVirtualGPS: false,
      mapStyle: 'eclipse',
      batterySaver: false,
      motionPaused: false,
      hapticsEnabled: true
    }
  };
}

export function loadGameState(): GameState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createInitialGameState();
    const parsed = JSON.parse(raw);
    const base = createInitialGameState();
    const savedQuests: MissionQuest[] = Array.isArray(parsed.quests) ? parsed.quests : base.quests;
    const mergedQuests = [
      ...savedQuests,
      ...INITIAL_QUESTS.filter((iq) => !savedQuests.some((sq) => sq.id === iq.id))
    ];
    return {
      ...base,
      ...parsed,
      quests: mergedQuests,
      inventory: { ...base.inventory, ...(parsed.inventory || {}) },
      stats: { ...base.stats, ...(parsed.stats || {}) },
      settings: { ...base.settings, ...(parsed.settings || {}) }
    };
  } catch {
    return createInitialGameState();
  }
}

export function saveGameState(state: GameState) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // ignore quota errors
  }
}

export function saveActiveSpawns(spawns: TrainerEncounterSpawn[]) {
  try {
    localStorage.setItem(SPAWNS_KEY, JSON.stringify(spawns));
  } catch {
    // ignore
  }
}

export function loadActiveSpawns(): TrainerEncounterSpawn[] {
  try {
    const raw = localStorage.getItem(SPAWNS_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}
