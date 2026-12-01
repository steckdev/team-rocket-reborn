export type DifficultyTier = 1 | 2 | 3 | 4 | 5;

export type ConscienceChoiceType = 'snag' | 'extort' | 'mercy';

export type EmotionalState =
  | 'shadow_overclocked' // Snagged & infused with Shadow Surge (+20% ATK, crimson aura)
  | 'homesick'           // Snagged when it was a kind trainer's ONLY Pokemon (sad, conflicted)
  | 'liberated'          // Snagged from an arrogant/neglectful trainer (eager & fierce!)
  | 'reconciled'         // Won over through care & rations in the Rocket Hideout
  | 'loyal_stray'        // Voluntarily joined after witnessing secret Rocket mercy
  | 'starter_partner';   // Issued by Rocket Quartermaster on Day 1

export interface PokemonMove {
  id: string;
  name: string;
  type: string;
  power: number;
  energy: number;
}

export interface PokemonEvolution {
  toId: string;
  toDexNr: number;
  candies: number;
}

export interface PokemonSpecies {
  dexNr: number;
  id: string;
  name: string;
  generation: 1 | 2;
  primaryType: string;
  secondaryType: string | null;
  stats: {
    attack: number;
    defense: number;
    stamina: number;
  };
  minCp: number;
  maxCp: number;
  tierGrade: string;
  isLegendaryOrMythical: boolean;
  isRocketSignature: boolean;
  quickMoves: PokemonMove[];
  chargedMoves: PokemonMove[];
  evolutions: PokemonEvolution[];
  spriteUrl: string;
  shinyUrl: string;
  fallbackSpriteUrl: string;
  backgroundUrl: string;
  cryFreq: number;
}

export interface Operative {
  id: string;
  codename: string;
  name: string;
  title: string;
  sprite: string;
  quote: string;
  bio: string;
  perkName: string;
  perkDescription: string;
  starterDexNr: number;
  starterNickname: string;
  surpriseBonus: number;
  attackMultiplier: number;
  snagRateBonus: number;
  gadgetEfficiency: number;
  startingGadget: string;
}

export interface Disguise {
  id: string;
  name: string;
  tagline: string;
  icon: string;
  sprite: string;
  description: string;
  effectiveClasses: TrainerClassCategory[];
  surpriseBonus: number; // +0.0 to +0.50 ambush & snag bonus when effective
  comedicRevealLine: string;
  trainerFooledReaction: string;
  unlockRank: number;
  costCredits: number;
}

export type TrainerClassCategory =
  | 'innocent_kid'
  | 'elder_citizen'
  | 'casual_traveler'
  | 'route_hobbyist'
  | 'wealthy_snob'
  | 'ace_contender'
  | 'league_authority';

export type MoralWeight = 'heartbreaking' | 'sympathetic' | 'neutral' | 'arrogant_jerk' | 'rival_hunter';

export interface TrainerArchetype {
  id: string;
  name: string;
  trainerClass: string;
  category: TrainerClassCategory;
  tier: DifficultyTier;
  recommendedRank: number;
  sprite: string;
  emojiAvatar: string;
  moralWeight: MoralWeight;
  isOnlyPokemon: boolean;
  useOpenDexPool?: boolean; // Draws dynamically from all 251 species in this Tier, weighted toward Unsnagged!
  partySizeRange: [number, number];
  signaturePoolDex: number[];
  supportPoolDex: number[];
  innocentGreeting: string;
  disguiseSpecificGreetings?: Partial<Record<string, string>>;
  shockedRevealReaction: string;
  defeatPlea: string;
  heartstringDetail: string; // Shown in the Moral Dilemma card!
  snagConsequenceText: string;
  extortReactionText: string;
  mercyReactionText: string;
  baseCreditsReward: number;
  favorOnSnag: number;
  humanityDeltaOnSnag: number; // Negative for innocent/elder, positive/0 for arrogant_jerk!
  humanityDeltaOnMercy: number;
}

export interface ActiveTrainerPokemon {
  dexNr: number;
  species: PokemonSpecies;
  nickname: string | null;
  cp: number;
  maxHp: number;
  isShiny: boolean;
  isSignatureAce: boolean;
  bondYearsText: string;
}

export interface TrainerEncounterSpawn {
  id: string;
  lat: number;
  lng: number;
  archetype: TrainerArchetype;
  party: ActiveTrainerPokemon[];
  tier: DifficultyTier;
  auraColor: string;
  tierLabel: string;
  spawnedAt: number;
  expiresAt: number;
}

export interface CapturedPokemon {
  instanceId: string;
  dexNr: number;
  nickname: string | null;
  cp: number;
  isShiny: boolean;
  emotionalState: EmotionalState;
  isShadowBoosted: boolean;
  shadowStage?: 0 | 1 | 2 | 3;
  trustLevel: number; // 1 to 10 (Replaces Bond Level)
  trustXP: number;
  capturedAt: number;
  originStory: {
    trainerName: string;
    trainerClass: string;
    wasOnlyPokemon: boolean;
    moralWeight: MoralWeight;
    note: string;
  };
  quickMoveId: string;
  chargedMoveId: string;
  timesFed: number;
  timesTrained: number;
  kmWalked: number;
  isSquadMember?: boolean;
  isFavorite?: boolean;
}

export interface RocketItem {
  id: string;
  name: string;
  icon: string;
  sprite?: string;
  category: 'energy' | 'currency' | 'snag_ball' | 'gadget' | 'ration' | 'shard' | 'material';
  description: string;
  gameplayEffect: string;
  snagBonus?: number;
  trustXP?: number;
  healPercent?: number;
  priceCredits?: number;
}

export interface GadgetRecipe {
  id: string;
  resultItemId: string;
  resultQty: number;
  name: string;
  icon: string;
  category: 'snag_tech' | 'sabotage' | 'shadow_serum' | 'disguise_kit';
  description: string;
  effectSummary: string;
  craftTimeSeconds: number;
  ingredients: { itemId: string; quantity: number }[];
}

export interface WorkbenchSlot {
  id: string;
  recipeId: string | null;
  startedAt: number | null;
  finishesAt: number | null;
  isReady: boolean;
}

export interface Waypoint {
  id: string;
  name: string;
  type: 'pokestop_hijack' | 'safehouse' | 'gym_bastion' | 'black_market' | 'pokecenter_raid';
  icon: string;
  sprite?: string;
  color: string;
  lat: number;
  lng: number;
  cooldownUntil: number;
  distMeters?: number;
  inRange?: boolean;
  gymDefender?: {
    leaderName: string;
    leaderTitle: string;
    dexNr: number;
    pokemonName: string;
    cp: number;
    spriteUrl: string;
  };
}

export type ExecutiveId = 'giovanni' | 'jessie_james' | 'petrel' | 'ariana' | 'archer';

export interface ExecutiveInfo {
  id: ExecutiveId;
  name: string;
  title: string;
  division: string;
  quote: string;
  philosophy: string;
  emoji: string;
  sprite: string;
  accentColor: string;
  glowColor: string;
  passivePerkName: string;
  passivePerkDesc: string;
}

export interface SagaDialogueStep {
  speaker: string;
  speakerRole: string;
  emoji: string;
  avatar?: string;
  text: string;
  stageDirection?: string;
}

export interface HeistStage {
  id: string;
  stageTitle: string;
  trainerArchetypeId: string;
  recommendedDisguiseId: string;
  narrativeIntro: string;
}

export interface HeistOperation {
  id: string;
  title: string;
  subtitle: string;
  locationLabel: string;
  requiredRank: number;
  bannerColor: string;
  bossSprite: string;
  briefingText: string;
  stages: HeistStage[];
  completionReward: {
    credits: number;
    favor: number;
    shadowShards: number;
    bonusDexNr: number;
    bonusPokemonLabel: string;
  };
}

export interface SagaBranchChoice {
  id: string;
  label: string;
  alignment: 'ruthless' | 'theatrical' | 'merciful';
  responseSpeaker: string;
  responseText: string;
  favorReward: number;
  humanityDelta: number;
  creditsReward: number;
}

export interface SagaChapter {
  id: string;
  actNumber: number;
  title: string;
  subtitle: string;
  executiveId: ExecutiveId;
  requiredRank: number;
  worldDarknessDescription: string;
  rewardFavor: number;
  rewardCredits: number;
  rewardItem?: { itemId: string; qty: number };
  unlocksRankTitle?: string;
  dialogue: SagaDialogueStep[];
  branchChoice: {
    prompt: string;
    options: SagaBranchChoice[];
  };
  tacticalDirective: string;
}

export interface RocketRankInfo {
  rank: number;
  title: string;
  minFavor: number;
  badgeIcon: string;
  perkText: string;
  maxEncounterTier: DifficultyTier;
}

export interface MissionQuest {
  id: string;
  title: string;
  desc: string;
  target: number;
  current: number;
  reward: Record<string, number>;
  claimed: boolean;
  alignmentTag?: 'shadow' | 'comedy' | 'heart';
}

export interface ToastNotification {
  id: string;
  title?: string;
  message: string;
  type: 'info' | 'success' | 'warning' | 'error' | 'shadow' | 'heart';
}

export interface GameSettings {
  soundEnabled: boolean;
  driveMode: boolean;
  useVirtualGPS: boolean;
  mapStyle: 'eclipse' | 'radar_noir' | 'daylight_cover';
  batterySaver?: boolean;
  motionPaused?: boolean;
  hapticsEnabled?: boolean;
}

export interface MoralLogEntry {
  id: string;
  timestamp: number;
  trainerName: string;
  trainerClass: string;
  pokemonName: string;
  pokemonDexNr: number;
  wasOnlyPokemon: boolean;
  choice: ConscienceChoiceType;
  summary: string;
}

export interface GameStats {
  trainersDefeated: number;
  pokemonSnagged: number;
  onlyPokemonSnagged: number;
  trainersSpared: number;
  secretMerciesGiven: number;
  pokestopsHijacked: number;
  disguiseAmbushes: number;
  dramaticMottosRecited: number;
  gymsRaided: number;
  pokecentersRaided?: number;
  duplicatesDispatched?: number;
  shadowSurgeTriggeredCount?: number;
  shadowInfusions?: number;
  gadgetsCrafted: number;
  pokemonReturnedToOwners: number;
  kmWalked: number;
}

export interface GameState {
  operativeId: string;
  hasChosenOperative: boolean;
  partnerInstanceId: string | null;
  squadInstanceIds: string[]; // Up to 3 active battle Pokemon
  equippedDisguiseId: string;
  unlockedDisguiseIds: string[];
  customMottoLine1: string;
  customMottoLine2: string;
  activeExecutiveId: ExecutiveId;
  completedSagaChapters: string[];
  completedHeists?: string[];
  giovanniFavor: number;   // Drives Rocket Rank 1 -> 7 (Right Hand to Giovanni!)
  humanityScore: number;   // 0 (Pure Shadow Ruthless) to 100 (Secretly Soft-Hearted Anti-Hero), starts at 55
  worldDarknessIndex: number; // 0 to 100 — rises as Team Rocket terrorizes routes!
  wantedHeat?: number;     // 0 to 100 — Police Pursuit Heat from Mischief & PokéCenter Raids!
  totalKmWalked: number;
  buddyKmProgress: number;
  lastDailyReset: string;
  inventory: Record<string, number>;
  candiesByDex: Record<number, number>;
  hideoutRoster: CapturedPokemon[];
  seenDex: Record<number, number>;
  snaggedDex: Record<number, number>;
  attemptedSpawns: Record<string, { outcome: ConscienceChoiceType | 'lost' | 'walked_away'; timestamp: number }>;
  activeLureUntil: number | null;
  workbenches: WorkbenchSlot[];
  gymsRaidedToday: number;
  lastRaidDate: string;
  moralHistory: MoralLogEntry[];
  stats: GameStats;
  quests: MissionQuest[];
  settings: GameSettings;
}
