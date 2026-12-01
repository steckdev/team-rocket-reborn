# 🎨 Team Rocket: Reborn — Sprite Inventory & Asset Prompts Guide

All **60 custom game sprites** (`512x512` transparent PNGs with border-seeded alpha defringing, disconnected speck/text removal, tight character bounding-box crop, and uniform **56px outer padding** on all 4 sides) plus widescreen scene backdrops are extracted and wired via [`extract-sprites.mjs`](file:///Users/tylersteck/dev/team-rocket-reborn/scripts/extract-sprites.mjs).

---

## ✅ Complete Ingested Sprite Inventory (`public/sprites/` & `public/assets/`)

- **5 Playable Operatives (`public/sprites/operatives/`)**: `viper.png`, `bruiser.png`, `domino.png`, `rook.png`, `rocket_grunt_meowth.png`
- **Rocket Executive Council (`public/sprites/executives/`)**: `giovanni.png`, `giovanni_office.png`, `jessie_james.png`, `petrel.png`, `ariana.png`, `archer.png`
- **7 Wearable Disguises (`public/sprites/disguises/`)**: `trenchcoat_mustache.png`, `hollow_bush.png`, `nurse_joy_scrubs.png`, `ramen_vendor.png`, `officer_jenny_hat.png`, `silph_vip_suit.png`, `crimson_eclipse_coat.png`
- **4 Isometric Map Landmark Icons (`public/sprites/landmarks/`)**: `pokecenter.png`, `pokestop_hijack.png`, `safehouse.png`, `gym_bastion.png`
- **8 Snag-Ball, Gadget & Ration Icons (`public/sprites/items/`)**: `snag_ball.png`, `snag_vortex.png`, `snag_ball_ultra.png`, `snag_ball_phantom.png`, `smoke_bomb.png`, `rocket_ramen.png`, `disguise_kit.png`, `executive_crest.png`
- **28 Unique Traveling, Open-Dex, Heist & Pursuit Trainers (`public/sprites/trainers/`)**:
  - *Open-Dex Everyday & Cooltrainers (Full 251 Kanto + Johto Pool)*: `boy_trainer.png`, `girl_trainer.png`, `cooltrainer_boy.png`, `cooltrainer_girl.png`
  - *PokéCenter Mischief & Police Pursuit*: `real_nurse_joy.png`, `real_officer_jenny.png`, `swat_jenny.png`
  - *Tier 1★*: `bug_kid.png`, `old_man.png`, `preschooler_pip.png`, `youngster_joey.png`, `gameboy_kid.png`
  - *Tier 2★★*: `lavender_mei.png`, `grandma_myrtle.png`, `route_traveler_ethan.png`, `jar_bug_catcher.png`, `rich_boy.png`, `hiker_nob.png`, `vermilion_sailor.png`
  - *Tier 3★★★*: `blind_violinist_ren.png`, `beauty_valentina.png`, `super_nerd_jovan.png`, `dojo_koichi.png`, `ss_anne_captain.png`
  - *Tier 4★★★★*: `silph_exec_mercer.png`, `electric_ace_spark.png`, `ace_trainer.png`, `ranger_elena.png`, `rocket_elder_sage.png`
  - *Tier 5★★★★★*: `indigo_champion_kira.png`
- **Scene Backdrops (`public/assets/`)**: `key_art.jpg`, `pokecenter_raid_bg.jpg`, `armored_mewtwo.png`, plus 32 elemental clean square backgrounds (`public/assets/backgrounds/clean/`).

---

## 🖌️ Phase 4 Optional Expansion Prompts (Additional Heist Backdrops & Boss Variants)

Whenever generating new sheets, keep **`on a PURE SOLID WHITE (#FFFFFF) background with generous empty white margins and no text or borders`**, then run `node scripts/extract-sprites.mjs`.

### 🚢 1. S.S. Anne Twilight Deck Backdrop (16:9 Landscape)
> **Prompt:**  
> `Stylized 2D anime RPG widescreen battle background of the grand teakwood deck of a luxury ocean liner moored at twilight harbor under a dramatic crimson-and-violet eclipse sky, warm brass ship lanterns, gentle ocean reflections, no characters, no text.`

### 👻 2. Lavender Radio Spire Sanctum Backdrop (16:9 Landscape)
> **Prompt:**  
> `Stylized 2D anime RPG widescreen battle background of an eerie candlelit stone tower sanctum crossed with glowing violet radio-transmission coils, drifting mist, stained-glass moonlight, dramatic purple atmosphere, no characters, no text.`
