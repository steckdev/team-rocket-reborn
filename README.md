# 🔴 Team Rocket: Reborn — *The Crimson Eclipse Saga*

> **A Mobile-First GPS Anti-Hero Saga PWA**  
> Forked from the *Fantastic Beasts GO* cartography engine and powered by the *PokéPin Studio* dataset (`pogo-storage-cleaner`).

For years, Team Rocket grunts were comical punchlines—losing in seconds to ten-year-old prodigies and blasting off into the sky. Under **Operation: Crimson Eclipse**, everything has changed. Armed with **Resonant Snag-Balls** and outrageous roadside disguises, Team Rocket no longer hunts wild grass spawns: **every Pokémon you recruit is taken from Traveling Trainers on the road.**

Will you ruthlessly seize a seven-year-old Bug Kid's or widowed Grandfather's **only Pokémon** to climb toward **Giovanni's Right Hand**, shake down pompous Celadon trust-fund snobs with theatrical panache, or secretly toss Potions behind a smoke bomb to preserve your humanity?

---

## ✨ Key Gameplay Pillars

### 🎭 1. Outrageous Disguises & The Theatrical "Rocket Reveal!"
- Equip 7 unlockable disguises (*Trenchcoat & Fake Mustache*, *Walking Sudowoodo Shrubbery*, *Nurse Joy Wig & Cart*, *Midnight Ramen Peddler*, *Officer Jenny Cap*, *Silph Co. VIP Tuxedo*, *Unmasked Eclipse Coat*).
- Matching your disguise to a Traveling Trainer's class fools them completely (+Ambush Surprise & +Snag Lock!).
- Write your own **2-Line Signature Rocket Motto** and choose whether to rip off your disguise in a theatrical smoke-bomb spotlight or strike in a cold silent ambush!

### 💔 2. Emotional "Snag, Shake Down, or Spare?" Moral Dilemma
- **Zero Wild Spawns**: Every Pokémon comes from a defeated Trainer across **5 Escalating Difficulty Tiers** (*★☆☆☆☆ Innocent Passerby* up to *★★★★★ Indigo Champions & Kanto SWAT*).
- **Heartstring Vignettes**: Defeating *Old Man Hiroshi* or *Bug Catcher Leo* reveals when a partner is **THEIR ONLY POKÉMON**, contrasting sharply with liberating neglected rares from arrogant *Rich Boy Sterling* or corrupt *Silph Executives*.
- **Conscience & World Darkness Engine**:
  - **🔴 Override & Snag**: Captures their Pokémon (+High Giovanni Favor, shifts Conscience toward Ruthless, and deepens the map's **Crimson Eclipse**). Snagged "Only Pokémon" arrive `💔 Homesick` until reconciled with warm rations—or **secretly returned at midnight**!
  - **💴 Extort Protection Toll & Spare**: Classic pragmatic Rocket shakedown for bonus Rocket Credits while leaving their beloved partner unharmed.
  - **🩵 Secret Mercy**: Drop a Potion in the smoke (+Humanity, and occasionally inspires witnessing alley strays to voluntarily join your squad!).

### ⚔️ 3. Pokémon GO-Style Rocket Battles & Gym Bastion Raids
- Command a **3-Pokémon Rocket Squad** with real Fast Moves, Charged Move energy gauges, Protect Shields, mid-battle swaps, and Sabotage Gadgets (*Weezing Smoke Bombs*, *Overdrive Amps*).
- Raid **Indigo Gym Bastions** alongside Jessie, James & Meowth air-balloon cover to snag apex defenders (*Lapras, Snorlax, Aerodactyl, Alakazam, Dragonite, Tyranitar*).

### 👑 4. 6-Act Saga Campaign: *Rise to Giovanni's Right Hand*
- Climb **7 Rocket Ranks** (*Washout Grunt* → *Giovanni's Right Hand*), align with Executive Patrons (*Giovanni, Jessie & James, Petrel, Ariana, Archer*), and unlock **Vault-Zero Armored Mewtwo** in Act VI!

### 📊 5. 184-Species Target Dex & Elemental Clean Backdrops
- Features all **151 Original Kanto Pokémon** plus **32 Story-Critical Johto Dark-Surge & Heartstring Baby Pokémon** (*Togepi, Pichu, Mareep, Houndour, Houndoom, Murkrow, Sneasel, Wobbuffet, Umbreon, Tyranitar*) + *Armored Mewtwo*.

---

## 🚀 Local Development & Netlify Deployment

```bash
# Install dependencies
npm install

# Re-sync Pokédex JSON from pogo-storage-cleaner (optional)
npm run sync:pokedex

# Re-slice & defringe 2x2 sprite sheets with sharp (optional)
node scripts/extract-sprites.mjs

# Start local dev server (accessible on iPhone over Wi-Fi)
npm run dev:host

# Production TypeScript + Vite build
npm run build

# Direct CLI production deploy (once linked via netlify link)
npm run deploy
```
