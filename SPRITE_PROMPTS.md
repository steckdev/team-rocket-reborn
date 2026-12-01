# 🎨 Team Rocket: Reborn — Sprite Inventory & Asset Prompts Guide

All **44 custom game sprites** (`512x512` transparent PNGs with border-seeded alpha defringing, disconnected speck/text removal, tight character bounding-box crop, and uniform **56px outer padding** on all 4 sides) are extracted and wired via [`scripts/extract-sprites.mjs`](file:///Users/tylersteck/dev/team-rocket-reborn/scripts/extract-sprites.mjs).

---

## ✅ Complete Ingested Sprite Inventory (`public/sprites/`)

- **Playable Operatives (`public/sprites/operatives/`)**: `viper.png`, `bruiser.png`, `domino.png`, `rook.png`
- **Rocket Executive Council (`public/sprites/executives/`)**: `giovanni.png`, `jessie_james.png`, `petrel.png`, `ariana.png`, `archer.png`
- **7 Wearable Disguises (`public/sprites/disguises/`)**: `trenchcoat_mustache.png`, `hollow_bush.png`, `nurse_joy_scrubs.png`, `ramen_vendor.png`, `officer_jenny_hat.png`, `silph_vip_suit.png`, `crimson_eclipse_coat.png`
- **24 Unique Traveling & Heist Trainers (`public/sprites/trainers/`)**:
  - *Tier 1★*: `bug_kid.png`, `old_man.png`, `preschooler_pip.png`, `youngster_joey.png`, `gameboy_kid.png`
  - *Tier 2★★*: `lavender_mei.png`, `grandma_myrtle.png`, `route_traveler_ethan.png`, `jar_bug_catcher.png`, `rich_boy.png`, `hiker_nob.png`, `vermilion_sailor.png`
  - *Tier 3★★★*: `blind_violinist_ren.png`, `beauty_valentina.png`, `super_nerd_jovan.png`, `dojo_koichi.png`, `ss_anne_captain.png`
  - *Tier 4★★★★*: `silph_exec_mercer.png`, `electric_ace_spark.png`, `ace_trainer.png`, `ranger_elena.png`, `rocket_elder_sage.png`
  - *Tier 5★★★★★*: `swat_jenny.png`, `indigo_champion_kira.png`
- **Snag & Syndicate Icons (`public/sprites/items/`)**: `snag_ball.png`, `snag_vortex.png`, `disguise_kit.png`, `executive_crest.png`

---

## 🖌️ Phase 3 Optional Expansion Prompts (Map Landmarks & Heist Backdrops)

Whenever you generate new sheets, keep **`on a PURE SOLID WHITE (#FFFFFF) background with generous empty white margins and no text or borders`**, then run `node scripts/extract-sprites.mjs`.

### 📡 1. Custom 3D-Isometric Map Waypoint Icons (2x2 Sheet)
> **Prompt:**  
> `Clean 2x2 game landmark icon sheet on a PURE SOLID WHITE (#FFFFFF) background with wide empty white margins between the 4 icons and no text or borders. Cute stylized 2D RPG vector isometric building/spire icons: 1) Top-Left: Cyberpunk hijacked PokéStop spire glowing crimson with dark purple energy arcs; 2) Top-Right: Cozy back-alley midnight ramen stall safe-house glowing with warm amber lanterns; 3) Bottom-Left: Mysterious velvet-curtained black-market curio storefront with neon purple sign; 4) Bottom-Right: Grand fortified Pokémon Gym stadium bastion with golden floodlights.`

### 🚢 2. Widescreen Heist Arena Backdrops (16:9 Landscape)
> **Prompt (S.S. Anne Deck):**  
> `Stylized 2D anime RPG widescreen battle background of the grand teakwood deck of a luxury ocean liner moored at twilight harbor under a dramatic crimson-and-violet eclipse sky, warm brass ship lanterns, gentle ocean reflections, no characters, no text.`
