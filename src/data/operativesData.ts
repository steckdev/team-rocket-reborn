import { Operative, Disguise } from '../types';

export const OPERATIVES: Operative[] = [
  {
    id: 'viper_cassidy',
    codename: 'AGENT VIPER',
    name: 'Cassidy "Viper" Vance',
    title: 'Theatrical Chameleon & Disguise Virtuoso',
    sprite: '/sprites/operatives/viper.png',
    quote: '"Why fight a fair battle when you can hand them a flyer, flash a smile, and take their PokéBall before they blink?"',
    bio: 'Once assigned to humiliating mascot duty outside Celadon Game Corner, Viper perfected quick-change theatrical illusions. Trainers never realize they are speaking to Team Rocket until the smoke clears.',
    perkName: 'Master of Quick-Change',
    perkDescription: '+35% Disguise Surprise Bonus; Rattles opposing Trainers on Turn 1 and boosts Pay Day credit hauls.',
    starterDexNr: 52, // Meowth!
    starterNickname: 'Jackpot',
    surpriseBonus: 0.35,
    attackMultiplier: 1.05,
    snagRateBonus: 0.1,
    gadgetEfficiency: 1.0,
    startingGadget: 'smoke_bomb'
  },
  {
    id: 'bruiser_koga',
    codename: 'ENFORCER BRUISER',
    name: 'Butch "Bruiser" Koga',
    title: 'Cerulean Alleyway Enforcer',
    sprite: '/sprites/operatives/bruiser.png',
    quote: '"For ten years those smug badge-chasers laughed while we blasted off. Nobody\'s laughing on Route 24 tonight."',
    bio: 'Tired of losing to ten-year-old prodigies with plot armor, Bruiser spent months drilling type matchups in Silph Sub-Level B4. His Shadow-tuned strikes hit like a runaway Magnet Train.',
    perkName: 'Relentless Street Pressure',
    perkDescription: '+25% Fast & Charged Move Attack Power; intimidates arrogant Ace Trainers into burning Shields early.',
    starterDexNr: 23, // Ekans!
    starterNickname: 'Fang',
    surpriseBonus: 0.1,
    attackMultiplier: 1.25,
    snagRateBonus: 0.08,
    gadgetEfficiency: 1.0,
    startingGadget: 'shadow_amp'
  },
  {
    id: 'domino_009',
    codename: 'AGENT 009',
    name: 'Domino — "The Black Tulip"',
    title: 'Special Intelligence & Snag Recon',
    sprite: '/sprites/operatives/domino.png',
    quote: '"Every Trainer has a tell—and every PokéBall lock has a frequency waiting to be rewritten."',
    bio: 'Giovanni\'s prodigy intelligence scout. Armed with a custom Black Tulip signal interceptor, Domino overrides high-security PokéBall locks with surgical precision.',
    perkName: '009 Override Signal',
    perkDescription: '+30% Snag-Ball Capture Override Rate; highlights high-tier & rare Pokémon carriers on local radar.',
    starterDexNr: 109, // Koffing!
    starterNickname: 'Haze',
    surpriseBonus: 0.2,
    attackMultiplier: 1.1,
    snagRateBonus: 0.3,
    gadgetEfficiency: 1.1,
    startingGadget: 'snag_ball_ultra'
  },
  {
    id: 'rook_scrap',
    codename: 'TINKER ROOK',
    name: 'Rook "Blastproof" Tanaka',
    title: 'Ex-Washout Grunt & Snag-Gauntlet Inventor',
    sprite: '/sprites/operatives/rook.png',
    quote: '"I got blasted into orbit forty-seven times! On flight forty-eight, I wired a Snag coil out of toaster parts!"',
    bio: 'Formerly the lowest-ranked Grunt in Viridian Branch—famous for dropping his Rattata\'s PokéBall in puddles—Rook secretly built the portable Resonant Snag-Gauntlet that ignited Team Rocket\'s dark resurgence. Underneath the goggles, though, he still winces when kids cry.',
    perkName: 'Overclocked Scrap Gauntlet',
    perkDescription: '-25% Snag Energy cost, +35% Charged Move Energy generation, and extra sympathy rewards when showing Mercy.',
    starterDexNr: 228, // Houndour (Dark Surge!)
    starterNickname: 'Cinder',
    surpriseBonus: 0.15,
    attackMultiplier: 1.12,
    snagRateBonus: 0.18,
    gadgetEfficiency: 1.3,
    startingGadget: 'rocket_ramen'
  }
];

export const DISGUISES: Disguise[] = [
  {
    id: 'trenchcoat_mustache',
    name: 'Trenchcoat & Fake Mustache',
    tagline: '"Hello fellow law-abiding Pokémon enthusiast!"',
    icon: '🥸',
    sprite: '/sprites/disguises/trenchcoat_mustache.png',
    description: 'Two sizes too big, complete with round glasses and a glue-on mustache that peels in the wind. Somehow fools kids and distracted tourists every single time.',
    effectiveClasses: ['innocent_kid', 'casual_traveler'],
    surpriseBonus: 0.25,
    comedicRevealLine: 'AHA! This mustache was 100% synthetic polyester—AND 100% TEAM ROCKET!',
    trainerFooledReaction: '"Wait a second... your mustache just fell onto my shoes! YOU\'RE TEAM ROCKET?!"',
    unlockRank: 1,
    costCredits: 0
  },
  {
    id: 'hollow_bush',
    name: 'Walking Sudowoodo Shrubbery',
    tagline: '"Pay no attention to the rustling bush wearing combat boots."',
    icon: '🌳',
    sprite: '/sprites/disguises/hollow_bush.png',
    description: 'A leafy roadside shrub with sneaky eyeholes and Rocket boots peeking underneath. Ideal for ambushing Bug Catchers, Hikers, and nature-loving Route Hobbyists.',
    effectiveClasses: ['innocent_kid', 'route_hobbyist'],
    surpriseBonus: 0.38,
    comedicRevealLine: 'SURPRISE, TWERP! That wasn\'t photosynthesis—that was a TEAM ROCKET AMBUSH!',
    trainerFooledReaction: '"Aaaah! The bush has boots—and it just struck a dramatic villain pose!!"',
    unlockRank: 1,
    costCredits: 180
  },
  {
    id: 'nurse_joy_scrubs',
    name: 'Traveling Nurse Joy Wig & Cart',
    tagline: '"Free roadside PokéBall wellness checkup! Hand \'em right over!"',
    icon: '🩺',
    sprite: '/sprites/disguises/nurse_joy_scrubs.png',
    description: 'Pink curly wig, scowling bedside manner, and a rolling medicine cart. Elderly walkers and weary travelers gratefully place their PokéBalls right onto your tray...',
    effectiveClasses: ['elder_citizen', 'casual_traveler', 'innocent_kid'],
    surpriseBonus: 0.45,
    comedicRevealLine: 'We hope to see you NEVER! Your Pokémon\'s new prescription is TEAM ROCKET CUSTODY!',
    trainerFooledReaction: '"Heavens above! Nurse Joy doesn\'t scowl like a syndicate enforcer underneath her apron!"',
    unlockRank: 2,
    costCredits: 350
  },
  {
    id: 'ramen_vendor',
    name: 'Midnight Ramen Cart Peddler',
    tagline: '"Steaming hot Tonkotsu bowls for tired Challengers!"',
    icon: '🍜',
    sprite: '/sprites/disguises/ramen_vendor.png',
    description: 'Subtle red R headband and rich pork-bone broth aroma wafting down cold routes—nobody looks closely at the lantern banner until it\'s too late!',
    effectiveClasses: ['route_hobbyist', 'ace_contender', 'elder_citizen'],
    surpriseBonus: 0.4,
    comedicRevealLine: 'Order up! One steaming bowl of TROUBLE—and make it DOUBLE!',
    trainerFooledReaction: '"M-my noodles! Wait—why is there a giant R painted right on your ramen cart?!"',
    unlockRank: 2,
    costCredits: 420
  },
  {
    id: 'officer_jenny_hat',
    name: 'Officer Jenny Inspection Cap',
    tagline: '"Official Kanto PokéBall Serial Number Audit! Don\'t resist!"',
    icon: '👮',
    sprite: '/sprites/disguises/officer_jenny_hat.png',
    description: 'A slightly crooked police cap, aviator shades, and a clipboard stamped "VERY OFFICIAL". Sends Rich Boys and rule-following Challengers scrambling to comply.',
    effectiveClasses: ['wealthy_snob', 'casual_traveler', 'ace_contender'],
    surpriseBonus: 0.44,
    comedicRevealLine: 'License REVOKED! Impersonating the law is a felony—good thing we\'re TEAM ROCKET!',
    trainerFooledReaction: '"H-hey! That badge is painted cardboard! Security!!"',
    unlockRank: 3,
    costCredits: 650
  },
  {
    id: 'silph_vip_suit',
    name: 'Silph Co. Talent Scout Tuxedo',
    tagline: '"We\'d like to sponsor your Pokémon for the Indigo Magazine cover!"',
    icon: '🎩',
    sprite: '/sprites/disguises/silph_vip_suit.png',
    description: 'Tailored charcoal pinstripe tuxedo with a golden star lapel pin and crimson contract scroll. Appeals directly to vain Rich Snobs, Ace Contenders, and League hopefuls.',
    effectiveClasses: ['wealthy_snob', 'ace_contender', 'league_authority'],
    surpriseBonus: 0.5,
    comedicRevealLine: 'Sign right on the dotted line—transferring full ownership to GIOVANNI\'S EMPIRE!',
    trainerFooledReaction: '"My sponsorship contract! You tricked me with flattery and velvet scrolls!"',
    unlockRank: 4,
    costCredits: 950
  },
  {
    id: 'crimson_eclipse_coat',
    name: 'Unmasked Crimson Eclipse Coat',
    tagline: '"No jokes. No costumes. Let them see the Red R coming."',
    icon: '🌑',
    sprite: '/sprites/disguises/crimson_eclipse_coat.png',
    description: 'Obsidian tactical mask and glowing crimson-shouldered Eclipse trenchcoat. Relies on Team Rocket\'s terrifying new reputation to freeze League Authorities in their tracks.',
    effectiveClasses: ['league_authority', 'ace_contender', 'wealthy_snob'],
    surpriseBonus: 0.42,
    comedicRevealLine: 'Kneel before the Crimson Eclipse. The era of Trainers always winning is over.',
    trainerFooledReaction: '"T-that crimson coat... the rumors from Saffron are true! Team Rocket isn\'t joking anymore!"',
    unlockRank: 5,
    costCredits: 1400
  }
];
