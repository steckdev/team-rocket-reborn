# 🔴 Team Rocket: Reborn — *The Crimson Eclipse Saga*

> **A Mobile-First GPS Anti-Hero Saga PWA**  
> Forked from the *Fantastic Beasts GO* cartography engine and powered by the *PokéPin Studio* dataset (`pogo-storage-cleaner`).

For years, Team Rocket grunts were comical punchlines—losing in seconds to ten-year-old prodigies and blasting off into the sky. Under **Operation: Crimson Eclipse**, everything has changed. Armed with **Resonant Snag-Balls** and outrageous roadside disguises, Team Rocket no longer hunts wild grass spawns: **every Pokémon you recruit is taken from Traveling Trainers, Gym Bastions, or Pokémon Center Heists.**

Will you ruthlessly seize a seven-year-old Bug Kid's or widowed Grandfather's **only Pokémon** to climb toward **Giovanni's Right Hand**, raid a Pokémon Center recovery tray under **Officer Jenny's** sirens, or secretly toss Potions behind a smoke bomb to preserve your humanity?

---

## ✨ Key Gameplay Pillars

### 🎭 1. Outrageous Disguises, Wanted Heat & The Theatrical "Rocket Reveal!"
- Choose from **5 Playable Operatives** (including classic *Recruit "Red-R" & Scruffy Meowth*) and **7 Wearable Disguises** (*Trenchcoat & Fake Mustache*, *Walking Sudowoodo Shrubbery*, *Nurse Joy Wig & Cart*, *Midnight Ramen Peddler*, *Officer Jenny Cap*, *Silph Co. VIP Tuxedo*, *Unmasked Eclipse Coat*).
- Matching your disguise to a Traveling Trainer's class fools them (+Ambush Surprise & +Snag Lock!), while **changing disguises sheds `-30%` Police Wanted Heat**!

### 🧢 2. Full 251 Kanto + Johto Collection via Everyday Boy/Girl Trainers
- **29 Unique Trainer Archetypes** across 5 Difficulty Tiers, including visible **Boy Trainers**, **Girl Trainers**, **Cooltrainer Boys**, and **Cooltrainer Girls** (`useOpenDexPool: true`) who dynamically roll across all **251 Kanto + Johto species** with a **58% Unsnagged Pokédex target boost** and **`NEW!` map badges**!

### 🚨 3. Pokémon Center Mischief Raids vs. Difficult Officer Jenny
- Spot isometric **Pokémon Centers** on the map and launch a **2-Stage Mischief Raid** over a custom interior heist backdrop:
  1. Break through **Real Nurse Joy's Chansey** Soft-Boiled wall before sirens wail.
  2. Survive **Officer Jenny's 3-Pokémon K-9 Pursuit** (*Growlithe*, *Magneton*, and CP 2480 *Arcanine* with **2 Police Riot Shields**).
  3. Swipe **1 of 3 Mystery Recovery-Tray PokéBalls** (weighted toward `✨ NEW DEX!` entries) — or pull a subtle Voltorb decoy prank!
- Letting **Wanted Heat** climb past `55%` dispatches roaming **Officer Jenny K-9 Patrols** directly onto your street radar!

### 🍬 4. Calibrated Pokémon Grind, Candy Economy & Viridian HQ Transfers
- **Authentic Pokémon Grind**: Powering up scales in both **Rocket Credits + Species Candy** (`1–4🍬` by CP bracket), Evolutions require calibrated **25 / 50 / 100 Species Candy**, and extra/duplicate catches can be **Dispatched to Viridian HQ** for `+3🍬 Species Candy`, `+25 Giovanni Favor`, and `+💴 55 Tribute` (alongside the high-Humanity *Midnight Return to Owner* option).

### 👑 5. 6-Act Saga Campaign & Special 3-Stage Heists
- Climb **7 Rocket Ranks** (`0 → 3,000 Favor` from *Washout Grunt* to *Giovanni's Right Hand*), complete 3 multi-stage **Special Heists** (*S.S. Anne*, *Forbidden Channel*, *Grid Blackout*), and unlock **Vault-Zero Armored Mewtwo (`#1500`)** in Act VI!

---

## 🚀 Local Development & Netlify Deployment

```bash
# Install dependencies
npm install

# Re-sync 252-species Pokédex JSON from pogo-storage-cleaner (optional)
npm run sync:pokedex

# Re-slice, defringe & 56px-pad all 60 sprites with sharp (optional)
node scripts/extract-sprites.mjs

# Start local dev server (accessible on iPhone over Wi-Fi)
npm run dev:host

# Production TypeScript + Vite build
npm run build
```
