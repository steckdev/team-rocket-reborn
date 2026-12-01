import { HeistOperation } from '../types';

export const HEIST_OPERATIONS: HeistOperation[] = [
  {
    id: 'heist_ss_anne',
    title: 'Operation S.S. Anne',
    subtitle: 'Luxury Liner Boarding & The Captain\'s Cabin',
    locationLabel: 'Vermilion Harbor Pier 7',
    requiredRank: 1,
    bannerColor: '#38bdf8',
    bossSprite: '/sprites/trainers/ss_anne_captain.png',
    briefingText:
      'The world-famous luxury liner S.S. Anne has dropped anchor at Vermilion Pier! Slip past the dockhands in disguise, crash the ballroom aristocrats, and confront seasick Master Mariner Captain Stern-Oak in his cabin!',
    stages: [
      {
        id: 'ss_stage_1',
        stageTitle: 'Stage 1: Gangplank Security',
        trainerArchetypeId: 'vermilion_sailor',
        recommendedDisguiseId: 'ramen_vendor',
        narrativeIntro: 'Harbor Sailor Barnaby is guarding the S.S. Anne gangplank with his sea-chest!'
      },
      {
        id: 'ss_stage_2',
        stageTitle: 'Stage 2: Grand Ballroom Gala',
        trainerArchetypeId: 'rich_boy_sterling',
        recommendedDisguiseId: 'silph_vip_suit',
        narrativeIntro: 'Rich Boy Sterling IV is bragging loudly by the buffet with his imported pedigree Pokémon!'
      },
      {
        id: 'ss_stage_3',
        stageTitle: 'Stage 3: The Seasick Captain\'s Dilemma',
        trainerArchetypeId: 'ss_anne_captain',
        recommendedDisguiseId: 'nurse_joy_scrubs',
        narrativeIntro: 'Inside the helm cabin, Captain Stern-Oak guards the legendary sea-partner who saved thirty sailors!'
      }
    ],
    completionReward: {
      credits: 450,
      favor: 120,
      shadowShards: 3,
      bonusDexNr: 131, // Lapras!
      bonusPokemonLabel: 'S.S. Anne Voyage Lapras'
    }
  },
  {
    id: 'heist_lavender_channel',
    title: 'Operation Forbidden Channel',
    subtitle: 'Purging the Rogue Old-Guard Occultist in Lavender',
    locationLabel: 'Lavender Memorial Spire',
    requiredRank: 2,
    bannerColor: '#c084fc',
    bossSprite: '/sprites/trainers/rocket_elder_sage.png',
    briefingText:
      'Rogue Rocket Elder Azawa has defied Giovanni, binding restless Lavender spirits with a crystal staff while terrifying mourners. Infiltrate the fog, navigate heartbroken pilgrims, and bring Azawa\'s spectral faction to heel!',
    stages: [
      {
        id: 'lav_stage_1',
        stageTitle: 'Stage 1: Incense Steps',
        trainerArchetypeId: 'lavender_mei',
        recommendedDisguiseId: 'nurse_joy_scrubs',
        narrativeIntro: 'Young pilgrim Mei clutches purple memorial flowers on the foggy steps...'
      },
      {
        id: 'lav_stage_2',
        stageTitle: 'Stage 2: Melody in the Mist',
        trainerArchetypeId: 'blind_musician_ren',
        recommendedDisguiseId: 'ramen_vendor',
        narrativeIntro: 'Sightless Violinist Ren plays a protective nocturne beside his guide partner.'
      },
      {
        id: 'lav_stage_3',
        stageTitle: 'Stage 3: Duel Against Rogue Elder Azawa',
        trainerArchetypeId: 'rocket_elder_sage',
        recommendedDisguiseId: 'crimson_eclipse_coat',
        narrativeIntro: 'Rogue Elder Azawa raises his crystal staff as Haunter materializes behind his cape!'
      }
    ],
    completionReward: {
      credits: 650,
      favor: 175,
      shadowShards: 5,
      bonusDexNr: 94, // Gengar!
      bonusPokemonLabel: 'Unbound Sanctum Gengar'
    }
  },
  {
    id: 'heist_vermilion_blackout',
    title: 'Operation Grid Blackout',
    subtitle: 'Short-Circuiting Surge\'s Vanguard & Kanto SWAT',
    locationLabel: 'Vermilion Power Relay',
    requiredRank: 4,
    bannerColor: '#facc15',
    bossSprite: '/sprites/trainers/electric_ace_spark.png',
    briefingText:
      'Kanto SWAT and Lt. Surge\'s high-voltage vanguard are powering an anti-Snag interference dome over central Kanto. Cut the relay, defeat Spark Vanguard Lexi, and break SWAT\'s blockade!',
    stages: [
      {
        id: 'grid_stage_1',
        stageTitle: 'Stage 1: Calibration Lab',
        trainerArchetypeId: 'super_nerd_jovan',
        recommendedDisguiseId: 'silph_vip_suit',
        narrativeIntro: 'Lab Tech Jovan monitors the anti-Snag frequency shield on his holographic tablet!'
      },
      {
        id: 'grid_stage_2',
        stageTitle: 'Stage 2: 100,000-Volt Turbine Hall',
        trainerArchetypeId: 'electric_ace_spark',
        recommendedDisguiseId: 'officer_jenny_hat',
        narrativeIntro: 'Surge Vanguard Lexi leaps from the catwalk in a crackling lightning bodysuit!'
      },
      {
        id: 'grid_stage_3',
        stageTitle: 'Stage 3: Armored SWAT Perimeter',
        trainerArchetypeId: 'swat_captain_jenny',
        recommendedDisguiseId: 'crimson_eclipse_coat',
        narrativeIntro: 'Commander Jenny\'s Kanto SWAT unit surrounds the substation exit with megaphones blaring!'
      }
    ],
    completionReward: {
      credits: 950,
      favor: 250,
      shadowShards: 6,
      bonusDexNr: 243, // Raikou!
      bonusPokemonLabel: 'Blackout Storm Raikou'
    }
  }
];
