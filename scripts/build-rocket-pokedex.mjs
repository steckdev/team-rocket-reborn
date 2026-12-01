import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.join(__dirname, '..');
const sourcePokedexPath = '/Users/tylersteck/dev/pogo-storage-cleaner/app/public/data/pokedex.json';
const sourceTiersPath = '/Users/tylersteck/dev/pogo-storage-cleaner/app/public/data/tier_resources.json';

// Curated Gen 2 Dark-Surge, Rocket-Signature & Heartstring Baby Pokemon (#152-251)
const JOHTO_STORY_DEX_NUMBERS = new Set([
  169, // Crobat (Rocket Executive staple)
  172, // Pichu (Heartstring baby)
  173, // Cleffa (Heartstring baby)
  175, // Togepi (Heartstring egg baby!)
  176, // Togetic
  179, // Mareep (Innocent shepherd partner)
  180, // Flaaffy
  181, // Ampharos
  183, // Marill
  184, // Azumarill
  185, // Sudowoodo (Disguise inspiration!)
  194, // Wooper
  196, // Espeon
  197, // Umbreon (World shifting to Dark)
  198, // Murkrow (Rocket street scout)
  199, // Slowking
  200, // Misdreavus
  202, // Wobbuffet (Jessie's iconic comic-relief partner!)
  208, // Steelix
  212, // Scizor
  214, // Heracross
  215, // Sneasel (Silver / Rocket thief signature)
  216, // Teddiursa (Heartstring cub)
  217, // Ursaring
  228, // Houndour (Archer & Rocket Dark Surge signature!)
  229, // Houndoom
  230, // Kingdra
  242, // Blissey (Nurse Joy disguise target!)
  246, // Larvitar
  247, // Pupitar
  248, // Tyranitar (Apex Dark powerhouse)
  249  // Lugia (Project XD001 Shadow Myth)
]);

const ROCKET_SIGNATURE_DEX = new Set([
  19, 20, 23, 24, 41, 42, 52, 53, 69, 70, 71, 88, 89, 108, 109, 110,
  111, 112, 115, 122, 137, 150, 169, 198, 202, 215, 228, 229, 248
]);

const TYPE_BG_MAP = {
  Bug: '/assets/backgrounds/bug_square.png',
  Dark: '/assets/backgrounds/dark_square.png',
  Dragon: '/assets/backgrounds/dragon_square.png',
  Electric: '/assets/backgrounds/lightning_square.png',
  Fairy: '/assets/backgrounds/fairy_square.png',
  Fighting: '/assets/backgrounds/fighting_square.png',
  Fire: '/assets/backgrounds/fire_square.png',
  Flying: '/assets/backgrounds/flying_square.png',
  Ghost: '/assets/backgrounds/ghost_square.png',
  Grass: '/assets/backgrounds/grass_square.png',
  Ground: '/assets/backgrounds/ground_square.png',
  Ice: '/assets/backgrounds/ice_square.png',
  Normal: '/assets/backgrounds/normal_square.png',
  Poison: '/assets/backgrounds/poison_square.png',
  Psychic: '/assets/backgrounds/psychic_square.png',
  Rock: '/assets/backgrounds/rock_square.png',
  Steel: '/assets/backgrounds/steel_square.png',
  Water: '/assets/backgrounds/water_square.png'
};

function calcMaxCp(attack, defense, stamina) {
  const cpm40 = 0.7903;
  const cp = Math.floor(
    ((attack + 15) * Math.sqrt(defense + 15) * Math.sqrt(stamina + 15) * cpm40 * cpm40) / 10
  );
  return Math.max(10, cp);
}

function extractMoves(movesObj, isCharged = false) {
  if (!movesObj || typeof movesObj !== 'object') return [];
  const entries = Object.values(movesObj).map((m) => {
    const typeName = m?.type?.names?.English || 'Normal';
    const power = m?.combat?.power ?? m?.power ?? (isCharged ? 60 : 6);
    const rawEnergy = m?.combat?.energy ?? m?.energy ?? (isCharged ? -45 : 7);
    return {
      id: m.id,
      name: m?.names?.English || m.id,
      type: typeName,
      power: Math.max(isCharged ? 35 : 4, power),
      energy: isCharged ? Math.min(100, Math.max(30, Math.abs(rawEnergy))) : Math.max(6, Math.abs(rawEnergy))
    };
  });

  if (entries.length === 0) {
    return isCharged
      ? [{ id: 'STRUGGLE', name: 'Struggle', type: 'Normal', power: 50, energy: 40 }]
      : [{ id: 'TACKLE_FAST', name: 'Tackle', type: 'Normal', power: 6, energy: 8 }];
  }

  return entries.slice(0, 3);
}

function buildPokedex() {
  const rawList = JSON.parse(fs.readFileSync(sourcePokedexPath, 'utf-8'));
  let speciesTiers = {};
  if (fs.existsSync(sourceTiersPath)) {
    const tiers = JSON.parse(fs.readFileSync(sourceTiersPath, 'utf-8'));
    speciesTiers = tiers.speciesMap || {};
  }

  const byDex = new Map();
  const idToDex = new Map();

  for (const entry of rawList) {
    if (entry.dexNr && entry.id) {
      if (!idToDex.has(entry.id)) idToDex.set(entry.id, entry.dexNr);
    }
  }

  for (const entry of rawList) {
    const dex = entry.dexNr;
    if (!dex) continue;
    const isKanto = dex >= 1 && dex <= 151;
    const isCuratedJohto = JOHTO_STORY_DEX_NUMBERS.has(dex);
    if (!isKanto && !isCuratedJohto) continue;

    // Prefer base form over regional/costume forms
    const formId = entry.formId || '';
    const isBaseForm =
      formId === entry.id ||
      formId === `${entry.id}_NORMAL` ||
      (!formId.includes('ALOLA') &&
        !formId.includes('GALAR') &&
        !formId.includes('HISUI') &&
        !formId.includes('PALDEA') &&
        !formId.includes('ARMORED') &&
        !formId.includes('CLONE'));

    if (!byDex.has(dex) || (isBaseForm && byDex.get(dex)._nonBase)) {
      byDex.set(dex, { ...entry, _nonBase: !isBaseForm });
    }
  }

  const allowedDexSet = new Set(byDex.keys());

  const processed = Array.from(byDex.values())
    .sort((a, b) => a.dexNr - b.dexNr)
    .map((entry) => {
      const name = entry?.names?.English || entry.id;
      const primaryType = entry?.primaryType?.names?.English || 'Normal';
      const secondaryType = entry?.secondaryType?.names?.English || null;
      const stats = {
        attack: entry?.stats?.attack || 120,
        defense: entry?.stats?.defense || 120,
        stamina: entry?.stats?.stamina || 120
      };
      const maxCp = calcMaxCp(stats.attack, stats.defense, stats.stamina);
      const minCp = Math.max(45, Math.round(maxCp * 0.14));

      const tierKey = name.toLowerCase();
      const tierInfo = speciesTiers[tierKey] || null;
      const tierGrade =
        tierInfo?.shadowAttackerTier ||
        tierInfo?.attackerTier ||
        (maxCp >= 3200 ? 'S' : maxCp >= 2500 ? 'A' : maxCp >= 1800 ? 'B' : 'C');

      const evolutions = (entry.evolutions || [])
        .map((ev) => {
          const targetDex = idToDex.get(ev.id);
          if (!targetDex || !allowedDexSet.has(targetDex)) return null;
          return {
            toId: ev.id,
            toDexNr: targetDex,
            candies: ev.candies || 50
          };
        })
        .filter(Boolean);

      const fallbackSprite = `https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/official-artwork/${entry.dexNr}.png`;

      return {
        dexNr: entry.dexNr,
        id: entry.id,
        name,
        generation: entry.dexNr <= 151 ? 1 : 2,
        primaryType,
        secondaryType,
        stats,
        minCp,
        maxCp,
        tierGrade,
        isLegendaryOrMythical: Boolean(entry.pokemonClass),
        isRocketSignature: ROCKET_SIGNATURE_DEX.has(entry.dexNr),
        quickMoves: extractMoves(entry.quickMoves, false),
        chargedMoves: extractMoves(entry.cinematicMoves, true),
        evolutions,
        spriteUrl: entry?.assets?.image || fallbackSprite,
        shinyUrl: entry?.assets?.shinyImage || entry?.assets?.image || fallbackSprite,
        fallbackSpriteUrl: fallbackSprite,
        backgroundUrl: TYPE_BG_MAP[primaryType] || '/assets/backgrounds/normal_square.png',
        cryFreq: Math.round(220 + ((entry.dexNr * 37) % 420))
      };
    });

  // Also add Armored Mewtwo as Special Rocket Saga Final Boss / Trophy (#1500)
  processed.push({
    dexNr: 1500,
    id: 'MEWTWO_ARMORED',
    name: 'Armored Mewtwo',
    generation: 1,
    primaryType: 'Psychic',
    secondaryType: 'Steel',
    stats: { attack: 260, defense: 278, stamina: 214 },
    minCp: 1850,
    maxCp: 4180,
    tierGrade: 'S+',
    isLegendaryOrMythical: true,
    isRocketSignature: true,
    quickMoves: [
      { id: 'CONFUSION_FAST', name: 'Confusion', type: 'Psychic', power: 16, energy: 12 },
      { id: 'IRON_TAIL_FAST', name: 'Iron Tail', type: 'Steel', power: 14, energy: 9 }
    ],
    chargedMoves: [
      { id: 'PSYSTRIKE', name: 'Psystrike', type: 'Psychic', power: 105, energy: 45 },
      { id: 'DYNAMIC_PUNCH', name: 'Dynamic Punch', type: 'Fighting', power: 90, energy: 50 }
    ],
    evolutions: [],
    spriteUrl: '/assets/armored_mewtwo.png',
    shinyUrl: '/assets/armored_mewtwo.png',
    fallbackSpriteUrl: '/assets/armored_mewtwo.png',
    backgroundUrl: '/assets/backgrounds/mega_ascension_square.png',
    cryFreq: 165
  });

  const srcOut = path.join(rootDir, 'src/data/rocketPokedex.json');
  const pubOut = path.join(rootDir, 'public/data/rocketPokedex.json');
  fs.writeFileSync(srcOut, JSON.stringify(processed, null, 2));
  fs.writeFileSync(pubOut, JSON.stringify(processed, null, 2));
  console.log(`Built Rocket Pokedex with ${processed.length} species (151 Kanto + ${processed.length - 152} Johto/Boss)!`);
}

buildPokedex();
