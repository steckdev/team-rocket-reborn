# 🎨 Team Rocket: Reborn — Sprite & Asset Generation Prompts

All initial character, trainer, item, and key-art assets in `public/sprites/` and `public/home_banner.jpg` are already generated, defringed, and wired into the game. Use the prompts below whenever you want to expand the roster with additional custom sprite sheets!

## 🖌️ Style & Automated Extraction Rules
- **Style**: Cute Chibi 2D RPG vector game sprite art, crisp dark outlines (2–4px), vibrant cel-shading with crimson/violet rim lighting.
- **Background**: **Always include `on a PURE SOLID WHITE (#FFFFFF) background with generous empty white margins between the 4 quadrants and no grid lines or text`**.
- **Pipeline**: Drop any new 2x2 sheet into `scripts/extract-sprites.mjs` and run `node scripts/extract-sprites.mjs` — `sharp`'s border-seeded flood-fill automatically removes the outer white background while preserving white eyes, teeth, and uniforms!

---

## 👑 1. Rocket Executive Council Sheet (2x2 Expansion)
> **Prompt:**  
> `Clean 2x2 character sprite sheet on a PURE SOLID WHITE (#FFFFFF) background with generous empty white margins between the 4 characters and no grid lines or text. Cute stylized 2D RPG chibi-proportioned vector sprites with crisp dark outlines: 1) Top-Left: Mafia-style syndicate boss in a sharp charcoal pinstripe suit with crimson lapel pin stroking a sleek cream cat; 2) Top-Right: Flamboyant villain duo standing back-to-back holding a red rose and theatrical cape; 3) Bottom-Left: Scheming master-of-disguise executive holding three comedy masks with a mischievous grin; 4) Bottom-Right: Cold silver-haired syndicate commander in a white-and-black executive uniform holding a holographic dark eclipse orb.`

---

## 🎭 2. Wearable Disguise Portrait Sheet (2x2 Expansion)
> **Prompt:**  
> `Clean 2x2 character sprite sheet on a PURE SOLID WHITE (#FFFFFF) background with wide margins and no text or borders. Cute 2D chibi RPG sprites of comical villain operatives wearing obvious, funny disguises: 1) Top-Left: Villain operative hiding inside a hollow leafy roadside bush costume with black boots peeking out the bottom; 2) Top-Right: Villain operative wearing a crooked pink Nurse wig and white apron pushing a squeaky medical cart; 3) Bottom-Left: Villain operative dressed as a midnight street ramen chef holding a steaming bowl of noodles with a sly wink; 4) Bottom-Right: Villain operative in an oversized tan trenchcoat, plastic glasses, and peeling fake mustache.`

---

## 🚶 3. Emotional Route Trainers Pack II (2x2 Expansion)
> **Prompt:**  
> `Clean 2x2 character sprite sheet on a PURE SOLID WHITE (#FFFFFF) background with wide margins and no text or borders. Cute expressive 2D chibi RPG trainer sprites: 1) Top-Left: Blind street violinist in a twilight scarf gently holding a violin bow with a serene expression; 2) Top-Right: Kindly grandmother baker in a flour-dusted apron holding a wicker scone basket looking startled; 3) Bottom-Left: Corrupt corporate executive in an expensive suit clutching a briefcase and sneering; 4) Bottom-Right: Heroic wildlife ranger in an emerald cloak shielding young trainers behind her.`
