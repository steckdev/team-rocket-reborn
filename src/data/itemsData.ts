import { RocketItem, GadgetRecipe } from '../types';

export const ROCKET_ITEMS: Record<string, RocketItem> = {
  snag_energy: {
    id: 'snag_energy',
    name: 'Snag Gauntlet Charge',
    icon: '⚡',
    category: 'energy',
    description: 'High-voltage resonant charge powering your Snag-Gauntlet and Gym Bastion breaches.',
    gameplayEffect: 'Used to initiate Trainer Ambushes (5⚡) & Gym Raids (15⚡). Replenishes at hijacked PokéStops.'
  },
  rocket_credits: {
    id: 'rocket_credits',
    name: 'Rocket Credits',
    icon: '💴',
    category: 'currency',
    description: 'Untraceable syndicate scrip earned from defeated Trainers, tolls, and Giovanni bounties.',
    gameplayEffect: 'Unlocks Disguises, Black Market Snag-Balls, and Shadow Tech.'
  },
  shadow_shards: {
    id: 'shadow_shards',
    name: 'Resonant Shadow Shards',
    icon: '🔮',
    category: 'shard',
    description: 'Crystallized dark-frequency shards harvested during Project Crimson Eclipse.',
    gameplayEffect: 'Used in Hideout Vault to Shadow-Overclock Pokémon (+20% Attack) or craft Phantom Snag-Balls.',
    priceCredits: 160
  },
  snag_ball_mk1: {
    id: 'snag_ball_mk1',
    name: 'Mk-I Snag-Ball',
    icon: '🔴',
    sprite: '/sprites/items/snag_ball.png',
    category: 'snag_ball',
    description: 'Standard Team Rocket override sphere capable of severing a defeated Trainer\'s PokéBall ID.',
    gameplayEffect: 'Base 1.0x Snag Override Multiplier.',
    snagBonus: 0.0,
    priceCredits: 65
  },
  snag_ball_ultra: {
    id: 'snag_ball_ultra',
    name: 'Mk-II Crimson Override Ball',
    icon: '⚫',
    sprite: '/sprites/items/snag_ball_ultra.png',
    category: 'snag_ball',
    description: 'Dual-coil gunmetal & amber Snag sphere engineered by Domino 009 for stubborn evolved Pokémon.',
    gameplayEffect: '+25% Snag Override Catch Rate.',
    snagBonus: 0.25,
    priceCredits: 165
  },
  snag_ball_phantom: {
    id: 'snag_ball_phantom',
    name: 'Phantom Eclipse Master-Snag',
    icon: '🟣',
    sprite: '/sprites/items/snag_ball_phantom.png',
    category: 'snag_ball',
    description: 'Crowned obsidian executive sphere infused with Shadow Shards. Almost never fails to rewrite ownership.',
    gameplayEffect: '+55% Snag Override Catch Rate (Near-guaranteed capture!).',
    snagBonus: 0.55,
    priceCredits: 420
  },
  smoke_bomb: {
    id: 'smoke_bomb',
    name: 'Weezing-Grade Smoke Bomb',
    icon: '💨',
    sprite: '/sprites/items/smoke_bomb.png',
    category: 'gadget',
    description: 'Blinding violet theatrical smoke canister for dramatic entrances or stunning opposing Pokémon.',
    gameplayEffect: 'Stuns enemy Pokémon for 4.5 seconds in battle & adds +15% Snag Rate.',
    snagBonus: 0.15,
    priceCredits: 95
  },
  shadow_amp: {
    id: 'shadow_amp',
    name: 'Overdrive Amp Injector',
    icon: '💉',
    category: 'gadget',
    description: 'Temporary combat frequency booster that surges your active Pokémon\'s attack output.',
    gameplayEffect: '+35% Fast & Charged Move Damage for the rest of the Trainer Battle.',
    priceCredits: 120
  },
  hyper_potion: {
    id: 'hyper_potion',
    name: 'Contraband Hyper Spray',
    icon: '🧪',
    category: 'gadget',
    description: 'Siphoned Silph Co. medical spray—heals your active Pokémon mid-battle or drops for Secret Mercy.',
    gameplayEffect: 'Restores 65% HP to your active squad member during battle.',
    healPercent: 0.65,
    priceCredits: 85
  },
  rocket_lure: {
    id: 'rocket_lure',
    name: 'Fake Prize-Tournament Beacon',
    icon: '📡',
    category: 'gadget',
    description: 'Broadcasts a phony "FREE RARE CANDY TOURNAMENT!" alert that lures gullible Trainers to your GPS!',
    gameplayEffect: 'Doubles Traveling Trainer spawn density around you for 15 minutes.',
    priceCredits: 240
  },
  rocket_ramen: {
    id: 'rocket_ramen',
    name: 'Safe-House Tonkotsu Ramen',
    icon: '🍜',
    sprite: '/sprites/items/rocket_ramen.png',
    category: 'ration',
    description: 'Jessie & James\'s favorite broke-grunt comfort meal. Melts away a Homesick Pokémon\'s distrust!',
    gameplayEffect: '+45 Trust XP in Hideout; helps Reconcile Homesick snagged Pokémon!',
    trustXP: 45,
    priceCredits: 70
  },
  rage_candy_bar: {
    id: 'rage_candy_bar',
    name: 'Mahogany RageCandyBar',
    icon: '🍫',
    category: 'ration',
    description: 'Infamous Johto Team Rocket souvenir sweet packed with high-calorie pep.',
    gameplayEffect: '+75 Trust XP & +15 bonus CP in Hideout!',
    trustXP: 75,
    priceCredits: 130
  },
  scrap_coil: {
    id: 'scrap_coil',
    name: 'Siphoned Magnet Coil',
    icon: '🔩',
    category: 'material',
    description: 'Salvaged from hijacked PokéStops for Snag-Ball fabrication.',
    gameplayEffect: 'Crafting component in the Gadget Workshop.'
  },
  silph_chip: {
    id: 'silph_chip',
    name: 'Decrypted Silph Chip',
    icon: '💾',
    category: 'material',
    description: 'PokéBall ID override transponder chip.',
    gameplayEffect: 'Crafting component for Ultra & Phantom Snag-Balls.'
  }
};

export const GADGET_RECIPES: GadgetRecipe[] = [
  {
    id: 'craft_ultra_snag',
    resultItemId: 'snag_ball_ultra',
    resultQty: 2,
    name: '2x Mk-II Crimson Override Balls',
    icon: '⚫',
    category: 'snag_tech',
    description: 'Wire a decrypted Silph chip into standard Snag shells for +25% override lock strength.',
    effectSummary: 'Produces 2 Mk-II Override Balls (+25% Snag Rate)',
    craftTimeSeconds: 20,
    ingredients: [
      { itemId: 'scrap_coil', quantity: 2 },
      { itemId: 'silph_chip', quantity: 1 }
    ]
  },
  {
    id: 'craft_phantom_snag',
    resultItemId: 'snag_ball_phantom',
    resultQty: 1,
    name: '1x Phantom Eclipse Master-Snag',
    icon: '🟣',
    category: 'snag_tech',
    description: 'Fuse Resonant Shadow Shards into a master-grade override core for near-unbreakable snags.',
    effectSummary: 'Produces 1 Phantom Master-Snag (+55% Snag Rate)',
    craftTimeSeconds: 45,
    ingredients: [
      { itemId: 'silph_chip', quantity: 2 },
      { itemId: 'shadow_shards', quantity: 2 }
    ]
  },
  {
    id: 'craft_smoke_pack',
    resultItemId: 'smoke_bomb',
    resultQty: 2,
    name: '2x Weezing Smoke Bombs',
    icon: '💨',
    category: 'sabotage',
    description: 'Compress pressurized smog canisters for theatrical reveals and battle stuns.',
    effectSummary: 'Produces 2 Smoke Bombs (Battle Stun + +15% Snag)',
    craftTimeSeconds: 15,
    ingredients: [{ itemId: 'scrap_coil', quantity: 2 }]
  },
  {
    id: 'craft_shadow_amp',
    resultItemId: 'shadow_amp',
    resultQty: 2,
    name: '2x Overdrive Amp Injectors',
    icon: '💉',
    category: 'shadow_serum',
    description: 'Distill a Shadow Shard into portable combat frequency amplifiers.',
    effectSummary: 'Produces 2 Overdrive Amps (+35% Battle Damage)',
    craftTimeSeconds: 25,
    ingredients: [
      { itemId: 'shadow_shards', quantity: 1 },
      { itemId: 'scrap_coil', quantity: 1 }
    ]
  }
];
