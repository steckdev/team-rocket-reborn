import { ExecutiveId, ExecutiveInfo, RocketRankInfo, SagaChapter } from '../types';

export const ROCKET_RANKS: RocketRankInfo[] = [
  {
    rank: 1,
    title: 'Washout Grunt',
    minFavor: 0,
    badgeIcon: '🩹',
    perkText: 'Access to Tier 1–2 Traveling Trainers, PokéCenter Mischief & Street Disguises',
    maxEncounterTier: 2
  },
  {
    rank: 2,
    title: 'Alleyway Enforcer',
    minFavor: 160,
    badgeIcon: '🥊',
    perkText: 'Unlocks Nurse Joy & Ramen Disguises; Tier 2–3 Challengers & Lavender Heist',
    maxEncounterTier: 3
  },
  {
    rank: 3,
    title: 'Velvet Chameleon',
    minFavor: 420,
    badgeIcon: '🎭',
    perkText: '+10% Disguise Surprise Rate; Unlocks Officer Jenny Cap & Cooltrainers',
    maxEncounterTier: 3
  },
  {
    rank: 4,
    title: 'Shadow Specialist',
    minFavor: 820,
    badgeIcon: '🌑',
    perkText: 'Unlocks Silph Tuxedo, Tier 4 Powerhouses, Grid Blackout & Shadow Overclocking',
    maxEncounterTier: 4
  },
  {
    rank: 5,
    title: 'Crimson Captain',
    minFavor: 1380,
    badgeIcon: '🦅',
    perkText: 'Unlocks Unmasked Eclipse Coat & Tier 5 Indigo Champions / Legendaries',
    maxEncounterTier: 5
  },
  {
    rank: 6,
    title: 'Executive Commander',
    minFavor: 2100,
    badgeIcon: '💎',
    perkText: '+15% All Squad Damage; Direct Command of Kanto & Johto Safe-Houses',
    maxEncounterTier: 5
  },
  {
    rank: 7,
    title: "Giovanni's Right Hand",
    minFavor: 3000,
    badgeIcon: '👑',
    perkText: 'Supreme Underboss of Team Rocket Reborn; Unlocks Vault-Zero Armored Mewtwo',
    maxEncounterTier: 5
  }
];

export function getRankFromFavor(favor: number): RocketRankInfo {
  let current = ROCKET_RANKS[0];
  for (const r of ROCKET_RANKS) {
    if (favor >= r.minFavor) current = r;
  }
  return current;
}

export function getNextRank(favor: number): RocketRankInfo | null {
  for (const r of ROCKET_RANKS) {
    if (favor < r.minFavor) return r;
  }
  return null;
}

export const EXECUTIVES: Record<ExecutiveId, ExecutiveInfo> = {
  giovanni: {
    id: 'giovanni',
    name: 'Boss Giovanni',
    title: 'Supreme Leader of Team Rocket',
    division: 'Viridian Shadow Command',
    quote: '"For years my grunts were punchlines for children. Now the sky dims when they hear our footsteps. Impress me."',
    philosophy: 'Power is wasted on sentimental fools—yet true authority commands loyalty, not sloppy chaos. Bring me strength worthy of sitting at my right hand.',
    emoji: '🕴️🐈',
    sprite: '/sprites/executives/giovanni.png',
    accentColor: '#e11d48',
    glowColor: 'rgba(225, 29, 72, 0.5)',
    passivePerkName: "The Boss's Mandate",
    passivePerkDesc: '+25% Giovanni Favor earned from all battles and +15% Charged Move impact.'
  },
  jessie_james: {
    id: 'jessie_james',
    name: 'Jessie, James & Meowth',
    title: 'Veteran Field Legends (Comedic Mentors)',
    division: 'Theatrical Disguise & Heart Division',
    quote: '"Listen kid—blasting off 800 times taught us two things: ALWAYS nail your entrance pose, and maybe don\'t make seven-year-olds cry!"',
    philosophy: 'Style, panache, outrageous costumes, and secret soft spots! Snag from pompous rich snobs, put on a Broadway-worthy reveal, and keep your soul intact.',
    emoji: '🌹😼',
    sprite: '/sprites/executives/jessie_james.png',
    accentColor: '#c084fc',
    glowColor: 'rgba(192, 132, 252, 0.5)',
    passivePerkName: 'Double Trouble Panache',
    passivePerkDesc: '+35% Disguise Surprise effectiveness, +25% Extortion Credits, and faster Partner Trust gain!'
  },
  petrel: {
    id: 'petrel',
    name: 'Executive Petrel',
    title: 'Master of a Hundred Faces',
    division: 'Undercover Infiltration',
    quote: '"Hehehe! Why breach a Gym gate with explosives when you can stroll in dressed as Nurse Joy pushing a ramen cart?"',
    philosophy: 'Deception turns every roadside stroll into a checkmate. When a trainer realizes who they are talking to, half their battle composure is already shattered.',
    emoji: '🎭🃏',
    sprite: '/sprites/executives/petrel.png',
    accentColor: '#38bdf8',
    glowColor: 'rgba(56, 189, 248, 0.45)',
    passivePerkName: 'Mirage Ambush',
    passivePerkDesc: 'All Disguises fool +1 bonus tier of Trainers and grant +20% starting Charged Energy.'
  },
  ariana: {
    id: 'ariana',
    name: 'Executive Ariana',
    title: 'Crimson Matriarch',
    division: 'Elite Snag Operations',
    quote: '"Mercy doesn\'t fund safe-houses, darling. If a trainer can\'t defend their Pokémon, they never deserved to hold its PokéBall."',
    philosophy: 'Elegance backed by merciless efficiency. Target rare evolutions, override their PokéBalls cleanly, and make Kanto bow.',
    emoji: '👠🩸',
    sprite: '/sprites/executives/ariana.png',
    accentColor: '#fb7185',
    glowColor: 'rgba(251, 113, 133, 0.5)',
    passivePerkName: 'Velvet Iron Grip',
    passivePerkDesc: '+25% Snag-Ball Catch Probability across all tiers.'
  },
  archer: {
    id: 'archer',
    name: 'Executive Archer',
    title: 'Chief Architect of the Dark Surge',
    division: 'Project Crimson Eclipse',
    quote: '"Watch how the streetlights flicker when our Shadow Pokémon pass. Soon the Indigo League itself will beg for a truce."',
    philosophy: 'Total tactical dominance through Resonant Shadow Frequency. Overclock captured specimens and crush every League vigilante sent against us.',
    emoji: '🌑🐺',
    sprite: '/sprites/executives/archer.png',
    accentColor: '#60a5fa',
    glowColor: 'rgba(96, 165, 250, 0.5)',
    passivePerkName: 'Resonant Shadow Surge',
    passivePerkDesc: '+30% Damage for Shadow-Overclocked Pokémon and +2 Shadow Shards per victory.'
  }
};

export const SAGA_CHAPTERS: SagaChapter[] = [
  {
    id: 'act_1_no_more_jokes',
    actNumber: 1,
    title: 'Act I: No More Blasting Off',
    subtitle: 'From Punchlines to the Snag-Gauntlet Breakthrough',
    executiveId: 'jessie_james',
    requiredRank: 1,
    worldDarknessDescription: 'Dusk is just beginning to fall. Trainers still laugh when they hear the Team Rocket motto—unaware everything changed tonight.',
    rewardFavor: 85,
    rewardCredits: 220,
    rewardItem: { itemId: 'snag_ball_mk1', qty: 4 },
    dialogue: [
      {
        speaker: 'Meowth',
        speakerRole: 'Veteran Talker',
        emoji: '😼',
        text: 'Welcome to Sub-Basement 4, rookie! Used to be, every ten-year-old in Kanto treated Team Rocket like free XP piñatas. One Thunderbolt and BOOM—orbit time!',
        stageDirection: 'Sparks fly off a workbench lined with crimson cybernetic PokéBalls.'
      },
      {
        speaker: 'Jessie',
        speakerRole: 'Field Veteran',
        emoji: '🌹',
        text: 'Until Project Shadow Surge! With these new Resonant Snag-Balls, we aren\'t hunting wild Pidgeys in tall grass anymore. Every Pokémon we recruit comes straight off a defeated Trainer\'s belt!'
      },
      {
        speaker: 'James',
        speakerRole: 'Soft-Hearted Tactician',
        emoji: '🥀',
        text: 'Just... a quiet word of advice between us, kid. Putting on a ridiculous disguise and yelling our motto is glorious fun—but when you beat some trembling youngster or lonely grandpa and see it\'s their ONLY Pokémon... think twice before pulling that Snag trigger, okay?'
      }
    ],
    branchChoice: {
      prompt: 'Giovanni\'s intercom crackles on, asking what kind of Rocket operative you intend to become:',
      options: [
        {
          id: 'ruthless_vow',
          label: '"Whatever it takes to win. No Trainer\'s Pokémon is off-limits."',
          alignment: 'ruthless',
          responseSpeaker: 'Boss Giovanni',
          responseText: '"Cold. Ambitious. Let us see if your stomach matches your words on the streets."',
          favorReward: 45,
          humanityDelta: -8,
          creditsReward: 50
        },
        {
          id: 'theatrical_vow',
          label: '"A master of disguise and dramatic heists—targeting rich snobs and top contenders!"',
          alignment: 'theatrical',
          responseSpeaker: 'Jessie & James',
          responseText: '"NOW you\'re talking! Style, spectacle, and robbing pompous trust-fund brats blind!"',
          favorReward: 35,
          humanityDelta: 4,
          creditsReward: 100
        },
        {
          id: 'code_of_honor',
          label: '"Strong enough to crush Champions—without breaking innocent kids\' hearts."',
          alignment: 'merciful',
          responseSpeaker: 'James',
          responseText: '"Shh—keep your voice down around Archer! ...Between us, I\'m rooting for you, rookie."',
          favorReward: 25,
          humanityDelta: 12,
          creditsReward: 75
        }
      ]
    },
    tacticalDirective: 'Equip a matching Disguise BEFORE tapping Traveling Trainers to trigger a Surprise Ambush!'
  },
  {
    id: 'act_2_velvet_mask',
    actNumber: 2,
    title: 'Act II: The Art of the Velvet Mask',
    subtitle: 'Comedic Disguises & Psychological Shock on the Routes',
    executiveId: 'petrel',
    requiredRank: 2,
    worldDarknessDescription: 'Rumors spread across Cerulean and Vermilion: "That nice Nurse Joy on Route 5 was Team Rocket in a wig!"',
    rewardFavor: 130,
    rewardCredits: 320,
    rewardItem: { itemId: 'smoke_bomb', qty: 3 },
    dialogue: [
      {
        speaker: 'Executive Petrel',
        speakerRole: 'Master of Disguise',
        emoji: '🎭',
        text: 'Hehehe! Have you seen the notices pinned in Pokémon Centers? Trainers are terrified to accept free ramen or talk to bushes now!'
      },
      {
        speaker: 'Executive Petrel',
        speakerRole: 'Master of Disguise',
        emoji: '🃏',
        text: 'Here is the secret of the Rocket Reveal: first, wear the costume they trust most. Then, rip it off with theatrical flair! While their jaw is on the floor, your partner already has half a Charged Move ready!'
      }
    ],
    branchChoice: {
      prompt: 'A wealthy Celadon collector and an elderly walker both approach the crossroads. Who do you ambush in your Nurse Joy disguise?',
      options: [
        {
          id: 'target_collector',
          label: 'Lure the arrogant Celadon collector with a fake "Pedigree Checkup"!',
          alignment: 'theatrical',
          responseSpeaker: 'Executive Petrel',
          responseText: '"Brilliant! Rich snobs never suspect flattery—and their rare Pokémon practically jump into our arms!"',
          favorReward: 55,
          humanityDelta: 6,
          creditsReward: 150
        },
        {
          id: 'target_both',
          label: 'Set a double roadblock and shake down everyone on the road!',
          alignment: 'ruthless',
          responseSpeaker: 'Executive Ariana',
          responseText: '"Thorough and profitable. You\'re climbing faster than half my captains."',
          favorReward: 70,
          humanityDelta: -10,
          creditsReward: 180
        },
        {
          id: 'escort_elder',
          label: 'Wave the elderly walker safely past first, then ambush the collector alone.',
          alignment: 'merciful',
          responseSpeaker: 'Executive Petrel',
          responseText: '"Heh, selective theatre! Fewer witnesses crying to Officer Jenny keeps heat off our Safe-Houses anyway."',
          favorReward: 45,
          humanityDelta: 10,
          creditsReward: 110
        }
      ]
    },
    tacticalDirective: 'Customize your Rocket Motto in the Wardrobe! Reciting your Theatrical Motto stuns rattled Trainers.'
  },
  {
    id: 'act_3_tears_on_route_4',
    actNumber: 3,
    title: 'Act III: Whispers & Heartstrings',
    subtitle: 'The Weight of Stolen Partners in the Rocket Vault',
    executiveId: 'ariana',
    requiredRank: 3,
    worldDarknessDescription: 'Town streets empty early at twilight. Captured Pokémon inside the Hideout carry memories of the Trainers they left behind.',
    rewardFavor: 180,
    rewardCredits: 450,
    rewardItem: { itemId: 'snag_ball_ultra', qty: 3 },
    dialogue: [
      {
        speaker: 'Executive Ariana',
        speakerRole: 'Crimson Matriarch',
        emoji: '👠',
        text: 'Let\'s talk about what happens AFTER the Snag-Ball clicks shut, darling. Some operatives panic when a stolen Growlithe or Cubone stares at the vault door whimpering for its old owner.'
      },
      {
        speaker: 'James',
        speakerRole: 'Field Veteran',
        emoji: '🥀',
        text: 'Because Pokémon aren\'t slot-machine prizes, Ariana! If you snag someone\'s ONLY friend in the world, it arrives Homesick. Unless you treat it with genuine warmth—or only liberate Pokémon from jerks who mistreat them—that guilt stays on your ledger.'
      },
      {
        speaker: 'Executive Ariana',
        speakerRole: 'Crimson Matriarch',
        emoji: '🩸',
        text: 'Or you channel that turmoil into Shadow Overclocking for +20% raw combat fury! Either way, Giovanni watches results—not lullabies.'
      }
    ],
    branchChoice: {
      prompt: 'Inside the Hideout, a newly snagged Pokémon refuses its rations and stares toward the exit. How do you handle your roster?',
      options: [
        {
          id: 'shadow_overclock',
          label: 'Infuse it with Shadow Shards—turn its distress into unstoppable combat power!',
          alignment: 'ruthless',
          responseSpeaker: 'Executive Archer',
          responseText: '"Magnificent! A Shadow-Overclocked squad tears through Gym defenders like paper!"',
          favorReward: 85,
          humanityDelta: -14,
          creditsReward: 120
        },
        {
          id: 'warm_ramen_care',
          label: 'Sit beside it with warm Rocket Ramen until it trusts you as a true partner.',
          alignment: 'theatrical',
          responseSpeaker: 'Meowth',
          responseText: '"Dat\'s how James won over every partner he ever had! A full belly beats an iron cage any day!"',
          favorReward: 65,
          humanityDelta: 10,
          creditsReward: 120
        },
        {
          id: 'midnight_return_policy',
          label: 'Vow to return heartbroken "Only Pokémon" and build your squad from worthy rivals.',
          alignment: 'merciful',
          responseSpeaker: 'James',
          responseText: '"You\'ve got real backbone, kid. Even stray Pokémon on the streets notice honor like that!"',
          favorReward: 50,
          humanityDelta: 18,
          creditsReward: 90
        }
      ]
    },
    tacticalDirective: 'Visit the Hideout Vault to inspect each Pokémon\'s Origin Dossier, feed Rations to Reconcile, Shadow Overclock, or Midnight-Return!'
  },
  {
    id: 'act_4_saffron_blackout',
    actNumber: 4,
    title: 'Act IV: Crimson Eclipse Over Saffron',
    subtitle: 'Silph Co. Panics & League Vigilantes Mobilize',
    executiveId: 'archer',
    requiredRank: 4,
    worldDarknessDescription: 'Neon red R holograms flicker across Saffron skyscrapers. 7-Badge Vigilantes and Silph mercenaries now patrol the streets hunting YOU.',
    rewardFavor: 240,
    rewardCredits: 600,
    rewardItem: { itemId: 'shadow_shards', qty: 6 },
    dialogue: [
      {
        speaker: 'Executive Archer',
        speakerRole: 'Dark Surge Architect',
        emoji: '🌑',
        text: 'Look out over the city! Six months ago, a single kid in a red cap dismantled our Silph Co. takeover. Tonight, Silph Vice Presidents lock themselves indoors and League Ace Trainers travel in terrified pairs!'
      },
      {
        speaker: 'Boss Giovanni',
        speakerRole: 'Supreme Leader',
        emoji: '🕴️',
        text: 'Do not grow complacent, Archer. The Indigo League has dispatched Crimson-Hunters and Kanto SWAT units to crush our rising star. Defeat their champions—and prove our resurgence is permanent.'
      }
    ],
    branchChoice: {
      prompt: 'Silph Co. offers a secret bribe if you spare their corrupt executives and target rural towns instead:',
      options: [
        {
          id: 'crush_silph',
          label: 'Tear up the bribe AND snag Silph executives\' prize Lapras and Alakazam!',
          alignment: 'theatrical',
          responseSpeaker: 'Boss Giovanni',
          responseText: '"Ha! Never take crumbs from a corporation when you can take their crown jewels."',
          favorReward: 110,
          humanityDelta: 8,
          creditsReward: 250
        },
        {
          id: 'total_eclipse',
          label: 'Take Silph\'s credits AND raid both Saffron and the surrounding routes!',
          alignment: 'ruthless',
          responseSpeaker: 'Executive Archer',
          responseText: '"Utterly merciless. The World Darkness Index just surged across three cities!"',
          favorReward: 125,
          humanityDelta: -15,
          creditsReward: 350
        },
        {
          id: 'shield_towns',
          label: 'Focus all Rocket firepower strictly on League Champions, SWAT, and Silph elites.',
          alignment: 'merciful',
          responseSpeaker: 'Boss Giovanni',
          responseText: '"Interesting discipline. Breaking the strong intimidates a region far cleaner than bullying the weak."',
          favorReward: 95,
          humanityDelta: 14,
          creditsReward: 200
        }
      ]
    },
    tacticalDirective: 'Tier 4★ & 5★ Challengers carry 3-Pokémon teams! Bring a full 3-Pokémon Rocket Squad and save your Shields for Charged Moves.'
  },
  {
    id: 'act_5_executive_tribunal',
    actNumber: 5,
    title: 'Act V: The Executive Tribunal',
    subtitle: 'Rivalry at the Top — Archer & Proton Challenge Your Soul',
    executiveId: 'giovanni',
    requiredRank: 5,
    worldDarknessDescription: 'Crimson storm clouds gather over Viridian Gym. Only one seat remains beside Giovanni\'s throne.',
    rewardFavor: 320,
    rewardCredits: 850,
    rewardItem: { itemId: 'snag_ball_phantom', qty: 3 },
    dialogue: [
      {
        speaker: 'Executive Archer',
        speakerRole: 'Rival for Right Hand',
        emoji: '🐺',
        text: 'Boss Giovanni! Before you name this upstart your Right Hand, audit their Conscience Ledger! Are they forged in pure Shadow, or hiding soft-hearted hesitation beneath our emblem?!'
      },
      {
        speaker: 'Boss Giovanni',
        speakerRole: 'Supreme Leader',
        emoji: '🕴️',
        text: 'Silence, Archer. Every operative who ever groveled before me with mindless cruelty failed when tested by true Champions. Tell me, Commander—why do YOUR captured Pokémon fight harder for you than Archer\'s ever did?'
      }
    ],
    branchChoice: {
      prompt: 'Stand before Giovanni and the Executive Council to define your doctrine for Team Rocket Reborn:',
      options: [
        {
          id: 'doctrine_fear',
          label: '"Because fear is absolute. Under my hand, no Trainer in Kanto dares oppose us."',
          alignment: 'ruthless',
          responseSpeaker: 'Boss Giovanni',
          responseText: '"Spoken like a true conqueror of the Eclipse. Even Archer just stepped back."',
          favorReward: 150,
          humanityDelta: -12,
          creditsReward: 300
        },
        {
          id: 'doctrine_panache',
          label: '"Because we turned our old humiliation into unstoppable cunning, theatrical shock, and loyalty!"',
          alignment: 'theatrical',
          responseSpeaker: 'Jessie, James & Petrel',
          responseText: '"BRAVO!! Even Persian is purring! That\'s Team Rocket reborn with style!"',
          favorReward: 140,
          humanityDelta: 6,
          creditsReward: 300
        },
        {
          id: 'doctrine_antihero',
          label: '"Because true strength protects the helpless and humbles corrupt elites—a Syndicate with a code!"',
          alignment: 'merciful',
          responseSpeaker: 'Boss Giovanni',
          responseText: '"...Hah. A dangerous idealist in black. Yet your battle record is undeniable."',
          favorReward: 135,
          humanityDelta: 16,
          creditsReward: 300
        }
      ]
    },
    tacticalDirective: 'Reach Rank 7 (1,900 Giovanni Favor) to unlock Act VI and claim Armored Mewtwo!'
  },
  {
    id: 'act_6_right_hand_of_giovanni',
    actNumber: 6,
    title: "Act VI: Right Hand of Giovanni",
    subtitle: 'Coronation Under the Crimson Sky & The Armored Mewtwo Protocol',
    executiveId: 'giovanni',
    requiredRank: 7,
    worldDarknessDescription: 'Kanto stands transformed. At the top of Viridian Command, Giovanni opens Vault Zero.',
    rewardFavor: 500,
    rewardCredits: 1500,
    rewardItem: { itemId: 'snag_ball_phantom', qty: 5 },
    unlocksRankTitle: "Supreme Right Hand of Giovanni",
    dialogue: [
      {
        speaker: 'Boss Giovanni',
        speakerRole: 'Supreme Leader',
        emoji: '🕴️',
        text: 'Step forward, my Right Hand. You began as a nameless grunt expected to lose on a dusty roadside. Today, Indigo Champions whisper your codename in dread—or awe.'
      },
      {
        speaker: 'Boss Giovanni',
        speakerRole: 'Supreme Leader',
        emoji: '👑',
        text: 'Whether you walked the Path of Ruthless Shadow, Phantom Panache, or Hidden Honor, you accomplished what none of my Executives could: Team Rocket never blasts off in defeat again. Vault Zero—and Armored Mewtwo—now answer to YOU.'
      }
    ],
    branchChoice: {
      prompt: 'As Giovanni places the Crimson Crest upon your shoulder, choose how Team Rocket Reborn rules Kanto:',
      options: [
        {
          id: 'ending_crimson_empire',
          label: 'Inaugurate the Eternal Crimson Empire — Shadow reigns supreme over Kanto & Johto!',
          alignment: 'ruthless',
          responseSpeaker: 'Boss Giovanni',
          responseText: '"Let the Indigo Plateau tremble. Together, the world is ours!"',
          favorReward: 250,
          humanityDelta: -10,
          creditsReward: 500
        },
        {
          id: 'ending_phantom_syndicate',
          label: 'Crown the Phantom Syndicate — Grand heists, legendary flair, and toppling snobs forever!',
          alignment: 'theatrical',
          responseSpeaker: 'Jessie, James & Meowth',
          responseText: '"Prepare for trouble across EVERY region—and make it Executive Double!!"',
          favorReward: 250,
          humanityDelta: 8,
          creditsReward: 500
        },
        {
          id: 'ending_twilight_guardians',
          label: 'Reform Team Rocket from within — Outlaw protectors of forgotten Trainers and stray Pokémon!',
          alignment: 'merciful',
          responseSpeaker: 'Boss Giovanni',
          responseText: '"A bold new era indeed... You have earned the right to steer my empire\'s soul."',
          favorReward: 250,
          humanityDelta: 20,
          creditsReward: 500
        }
      ]
    },
    tacticalDirective: 'Check your Hideout Roster—Giovanni has entrusted Armored Mewtwo directly to your command!'
  }
];
