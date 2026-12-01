import fs from 'fs';
import path from 'path';
import sharp from 'sharp';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.join(__dirname, '..');
const brainDir = '/Users/tylersteck/.gemini/antigravity/brain/f54cd958-d218-4bbb-bd50-e356c0649c3f';
const uploadedDir = path.join(brainDir, '.user_uploaded');

/**
 * Extracts a specific sub-rectangle (either fractional [x0, y0, x1, y1] or pixel box),
 * adds a pure-white guard frame so border flood-fill wraps cleanly around all 4 sides,
 * removes outer white background while preserving internal whites (eyes, lab coats, gis, aprons),
 * strips tiny disconnected floating comic text/specks (like "SQUEAK"),
 * crops tightly to the character's exact pixel bounds, and adds uniform 56px padding in a 512x512 PNG.
 */
async function extractCleanPaddedSprite(imgPath, fracBox, outRelPath, options = {}) {
  const { minThreshold = 38, maxThreshold = 98, stripSmallIslandsUnder = 220 } = options;
  const meta = await sharp(imgPath).metadata();
  const W = meta.width;
  const H = meta.height;

  const left = Math.max(0, Math.round(fracBox[0] * W));
  const top = Math.max(0, Math.round(fracBox[1] * H));
  const width = Math.min(W - left, Math.round((fracBox[2] - fracBox[0]) * W));
  const height = Math.min(H - top, Math.round((fracBox[3] - fracBox[1]) * H));

  // Add a 12px white border prior to flood-fill so edge-touching sprites flood all around
  const { data, info } = await sharp(imgPath)
    .extract({ left, top, width, height })
    .extend({ top: 12, bottom: 12, left: 12, right: 12, background: { r: 255, g: 255, b: 255, alpha: 1 } })
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

  const w = info.width;
  const h = info.height;
  const visited = new Uint8Array(w * h);
  const queue = new Int32Array(w * h * 2);
  let qHead = 0;
  let qTail = 0;

  const getDist = (idx4) =>
    Math.hypot(255 - data[idx4], 255 - data[idx4 + 1], 255 - data[idx4 + 2]);

  const pushSeed = (x, y) => {
    const p = y * w + x;
    if (!visited[p] && getDist(p * 4) < minThreshold) {
      visited[p] = 1;
      queue[qTail++] = x;
      queue[qTail++] = y;
    }
  };

  for (let x = 0; x < w; x++) {
    pushSeed(x, 0);
    pushSeed(x, h - 1);
  }
  for (let y = 0; y < h; y++) {
    pushSeed(0, y);
    pushSeed(w - 1, y);
  }

  while (qHead < qTail) {
    const cx = queue[qHead++];
    const cy = queue[qHead++];
    const dirs = [
      [cx - 1, cy],
      [cx + 1, cy],
      [cx, cy - 1],
      [cx, cy + 1]
    ];
    for (const [nx, ny] of dirs) {
      if (nx < 0 || nx >= w || ny < 0 || ny >= h) continue;
      const nPos = ny * w + nx;
      if (visited[nPos]) continue;
      const d = getDist(nPos * 4);
      if (d < maxThreshold) {
        visited[nPos] = 1;
        if (d < minThreshold) {
          queue[qTail++] = nx;
          queue[qTail++] = ny;
        }
      }
    }
  }

  // Apply smoothstep alpha falloff to background pixels
  for (let p = 0; p < w * h; p++) {
    if (visited[p]) {
      const idx = p * 4;
      const d = getDist(idx);
      if (d < minThreshold) {
        data[idx + 3] = 0;
      } else {
        const t = (d - minThreshold) / (maxThreshold - minThreshold);
        data[idx + 3] = Math.round(255 * Math.min(1, Math.max(0, t * t * (3 - 2 * t))));
      }
    }
  }

  // Connected-component filter on opaque pixels to remove tiny floating text/specks (e.g. "SQUEAK", exclamation ticks)
  if (stripSmallIslandsUnder > 0) {
    const compVisited = new Uint8Array(w * h);
    const compPixels = [];
    for (let p = 0; p < w * h; p++) {
      if (compVisited[p] || data[p * 4 + 3] <= 24) continue;
      const members = [];
      let head = 0;
      compVisited[p] = 1;
      members.push(p);
      while (head < members.length) {
        const cur = members[head++];
        const cx = cur % w;
        const cy = (cur / w) | 0;
        for (let dy = -2; dy <= 2; dy++) {
          for (let dx = -2; dx <= 2; dx++) {
            const nx = cx + dx;
            const ny = cy + dy;
            if (nx < 0 || nx >= w || ny < 0 || ny >= h) continue;
            const np = ny * w + nx;
            if (!compVisited[np] && data[np * 4 + 3] > 24) {
              compVisited[np] = 1;
              members.push(np);
            }
          }
        }
      }
      compPixels.push(members);
    }

    const maxArea = compPixels.reduce((m, c) => Math.max(m, c.length), 0);
    for (const comp of compPixels) {
      if (comp.length < stripSmallIslandsUnder && comp.length < maxArea * 0.15) {
        for (const p of comp) {
          data[p * 4 + 3] = 0;
        }
      }
    }
  }

  // Tightly crop to the character's true bounding box, fit inside 400x400, then pad 56px on all 4 sides -> 512x512!
  const finalPng = await sharp(data, { raw: { width: w, height: h, channels: 4 } })
    .trim({ threshold: 10 })
    .resize(400, 400, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
    .extend({
      top: 56,
      bottom: 56,
      left: 56,
      right: 56,
      background: { r: 0, g: 0, b: 0, alpha: 0 }
    })
    .png()
    .toBuffer();

  const outPath = path.join(rootDir, outRelPath);
  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  fs.writeFileSync(outPath, finalPng);
  console.log(`✓ Padded 512x512 sprite: ${outRelPath}`);
}

async function runAll() {
  const Q_TL = [0.0, 0.0, 0.5, 0.5];
  const Q_TR = [0.5, 0.0, 1.0, 0.5];
  const Q_BL = [0.0, 0.5, 0.5, 1.0];
  const Q_BR = [0.5, 0.5, 1.0, 1.0];

  // 1. Key Art Banner
  const keyArt = path.join(brainDir, 'team_rocket_reborn_key_art_v2_1796105500979.jpg');
  if (fs.existsSync(keyArt)) {
    await sharp(keyArt).resize(1280, 720, { fit: 'cover' }).jpeg({ quality: 88 }).toFile(path.join(rootDir, 'public/home_banner.jpg'));
  }

  // 2. Operatives (Phase 1 Sheet)
  const opSheet = path.join(brainDir, 'villain_operatives_spritesheet_2x2_clean_1796105498621.jpg');
  await extractCleanPaddedSprite(opSheet, Q_TL, 'public/sprites/operatives/viper.png');
  await extractCleanPaddedSprite(opSheet, Q_TR, 'public/sprites/operatives/bruiser.png');
  await extractCleanPaddedSprite(opSheet, Q_BL, 'public/sprites/operatives/domino.png');
  await extractCleanPaddedSprite(opSheet, Q_BR, 'public/sprites/operatives/rook.png');

  // 3. Snag & Syndicate Item Icons (Phase 1 Sheet)
  const itSheet = path.join(brainDir, 'snag_item_icons_2x2_1796105482615.jpg');
  await extractCleanPaddedSprite(itSheet, Q_TL, 'public/sprites/items/snag_ball.png');
  await extractCleanPaddedSprite(itSheet, Q_TR, 'public/sprites/items/snag_vortex.png', { stripSmallIslandsUnder: 40 });
  await extractCleanPaddedSprite(itSheet, Q_BL, 'public/sprites/items/disguise_kit.png');
  await extractCleanPaddedSprite(itSheet, Q_BR, 'public/sprites/items/executive_crest.png');

  // 4. Core Trainers (Phase 1 Sheet: Bug Kid, Old Man, Rich Boy, Ace Trainer)
  const trSheet1 = path.join(brainDir, 'trainer_sprites_2x2_1796105483106.jpg');
  await extractCleanPaddedSprite(trSheet1, Q_TL, 'public/sprites/trainers/bug_kid.png');
  await extractCleanPaddedSprite(trSheet1, Q_TR, 'public/sprites/trainers/old_man.png');
  await extractCleanPaddedSprite(trSheet1, Q_BL, 'public/sprites/trainers/rich_boy.png');
  await extractCleanPaddedSprite(trSheet1, Q_BR, 'public/sprites/trainers/ace_trainer.png');

  // 5. USER UPLOADED SHEET 1 (Violinist Ren, Grandma Myrtle, VP Mercer, Ranger Elena)
  const up1 = path.join(uploadedDir, 'media_1796106906719_5cdf8934.jpg');
  await extractCleanPaddedSprite(up1, Q_TL, 'public/sprites/trainers/blind_violinist_ren.png');
  await extractCleanPaddedSprite(up1, Q_TR, 'public/sprites/trainers/grandma_myrtle.png');
  await extractCleanPaddedSprite(up1, Q_BL, 'public/sprites/trainers/silph_exec_mercer.png');
  await extractCleanPaddedSprite(up1, Q_BR, 'public/sprites/trainers/ranger_elena.png');

  // 6. USER UPLOADED SHEET 2 (BL: Jar-Poacher Bug Boy; BR: 3 Separate Trainers!)
  const up2 = path.join(uploadedDir, 'media_1796106906719_f9ef7fd5.jpg');
  await extractCleanPaddedSprite(up2, Q_BL, 'public/sprites/trainers/jar_bug_catcher.png');
  // Exact normalized horizontal splits from our pixel-span scan: [565..669], [686..769], [781..866] on 1024px width
  await extractCleanPaddedSprite(up2, [550 / 1024, 0.5, 677 / 1024, 1.0], 'public/sprites/trainers/youngster_joey.png');
  await extractCleanPaddedSprite(up2, [678 / 1024, 0.5, 775 / 1024, 1.0], 'public/sprites/trainers/route_traveler_ethan.png');
  await extractCleanPaddedSprite(up2, [776 / 1024, 0.5, 885 / 1024, 1.0], 'public/sprites/trainers/gameboy_kid.png');

  // 7. USER UPLOADED SHEET 3 (Spark Ace, Shadow Elder w/ Haunter, S.S. Anne Captain, Vermilion Sailor)
  const up3 = path.join(uploadedDir, 'media_1796106906720_8169beab.jpg');
  await extractCleanPaddedSprite(up3, Q_TL, 'public/sprites/trainers/electric_ace_spark.png', { stripSmallIslandsUnder: 45 });
  await extractCleanPaddedSprite(up3, Q_TR, 'public/sprites/trainers/rocket_elder_sage.png', { stripSmallIslandsUnder: 80 });
  await extractCleanPaddedSprite(up3, Q_BL, 'public/sprites/trainers/ss_anne_captain.png');
  await extractCleanPaddedSprite(up3, Q_BR, 'public/sprites/trainers/vermilion_sailor.png');

  // 8. USER UPLOADED SHEET 4 — WEARABLE DISGUISES (Bush, Nurse Joy w/ SQUEAK stripped, Ramen Cart, Trenchcoat)
  const up4 = path.join(uploadedDir, 'media_1796106906732_65a3f3bb.jpg');
  await extractCleanPaddedSprite(up4, Q_TL, 'public/sprites/disguises/hollow_bush.png');
  await extractCleanPaddedSprite(up4, Q_TR, 'public/sprites/disguises/nurse_joy_scrubs.png', { stripSmallIslandsUnder: 1800 });
  await extractCleanPaddedSprite(up4, Q_BL, 'public/sprites/disguises/ramen_vendor.png', { stripSmallIslandsUnder: 60 });
  await extractCleanPaddedSprite(up4, Q_BR, 'public/sprites/disguises/trenchcoat_mustache.png');

  // 9. USER UPLOADED SHEET 5 — ROCKET EXECUTIVES (Giovanni, Jessie & James, Petrel, Archer)
  const up5 = path.join(uploadedDir, 'media_1796106906732_a06d8cce.jpg');
  await extractCleanPaddedSprite(up5, Q_TL, 'public/sprites/executives/giovanni.png');
  await extractCleanPaddedSprite(up5, Q_TR, 'public/sprites/executives/jessie_james.png');
  await extractCleanPaddedSprite(up5, Q_BL, 'public/sprites/executives/petrel.png');
  await extractCleanPaddedSprite(up5, Q_BR, 'public/sprites/executives/archer.png', { stripSmallIslandsUnder: 40 });

  // 10. GENERATED SHEET A — Executive Ariana + Remaining 3 Disguises (Officer Jenny, Silph VIP, Crimson Eclipse)
  const genA = path.join(brainDir, 'villain_chibi_sprites_2x2_1796107058863.jpg');
  await extractCleanPaddedSprite(genA, Q_TL, 'public/sprites/executives/ariana.png');
  await extractCleanPaddedSprite(genA, Q_TR, 'public/sprites/disguises/officer_jenny_hat.png');
  await extractCleanPaddedSprite(genA, Q_BL, 'public/sprites/disguises/silph_vip_suit.png');
  await extractCleanPaddedSprite(genA, Q_BR, 'public/sprites/disguises/crimson_eclipse_coat.png');

  // 11. GENERATED SHEET B — Mei, Preschooler Pip, Dojo Koichi, SWAT Jenny
  const genB = path.join(brainDir, 'rpg_trainer_sprites_2x2_1796107061983.jpg');
  await extractCleanPaddedSprite(genB, Q_TL, 'public/sprites/trainers/lavender_mei.png');
  await extractCleanPaddedSprite(genB, Q_TR, 'public/sprites/trainers/preschooler_pip.png');
  await extractCleanPaddedSprite(genB, Q_BL, 'public/sprites/trainers/dojo_koichi.png');
  await extractCleanPaddedSprite(genB, Q_BR, 'public/sprites/trainers/swat_jenny.png');

  // 12. GENERATED SHEET C — Hiker Nob, Super Nerd Jovan, Champion Kira, Beauty Valentina
  const genC = path.join(brainDir, 'trainer_sprites_2x2_1796107058149.jpg');
  await extractCleanPaddedSprite(genC, Q_TL, 'public/sprites/trainers/hiker_nob.png');
  await extractCleanPaddedSprite(genC, Q_TR, 'public/sprites/trainers/super_nerd_jovan.png', { stripSmallIslandsUnder: 35 });
  await extractCleanPaddedSprite(genC, Q_BL, 'public/sprites/trainers/indigo_champion_kira.png');
  await extractCleanPaddedSprite(genC, Q_BR, 'public/sprites/trainers/beauty_valentina.png');

  // 13. USER UPLOADED SHEET 6 — Giovanni Office, Real Nurse Joy, Real Officer Jenny, Classic Rocket Grunt w/ Meowth
  const up6 = path.join(uploadedDir, 'media_1796107340177_4eed2ab4.jpg');
  await extractCleanPaddedSprite(up6, Q_TL, 'public/sprites/executives/giovanni_office.png');
  await extractCleanPaddedSprite(up6, Q_TR, 'public/sprites/trainers/real_nurse_joy.png', { stripSmallIslandsUnder: 35 });
  await extractCleanPaddedSprite(up6, Q_BL, 'public/sprites/trainers/real_officer_jenny.png');
  await extractCleanPaddedSprite(up6, Q_BR, 'public/sprites/operatives/rocket_grunt_meowth.png');

  // 14. PHASE 3 LANDMARK ICONS — PokéCenter, Hijacked PokéStop, Ramen Safe-House, Fortified Gym Bastion
  const landmarksSheet = path.join(brainDir, 'rpg_landmark_icons_2x2_1796108323804.jpg');
  await extractCleanPaddedSprite(landmarksSheet, Q_TL, 'public/sprites/landmarks/pokecenter.png');
  await extractCleanPaddedSprite(landmarksSheet, Q_TR, 'public/sprites/landmarks/pokestop_hijack.png', { stripSmallIslandsUnder: 40 });
  await extractCleanPaddedSprite(landmarksSheet, Q_BL, 'public/sprites/landmarks/safehouse.png');
  await extractCleanPaddedSprite(landmarksSheet, Q_BR, 'public/sprites/landmarks/gym_bastion.png');

  // 15. PHASE 3 EVERYDAY BOY & GIRL TRAINERS — Boy Trainer, Girl Trainer, Cooltrainer Boy, Cooltrainer Girl
  const boyGirlSheet = path.join(brainDir, 'trainer_sprite_sheet_2x2_1796108324458.jpg');
  await extractCleanPaddedSprite(boyGirlSheet, Q_TL, 'public/sprites/trainers/boy_trainer.png');
  await extractCleanPaddedSprite(boyGirlSheet, Q_TR, 'public/sprites/trainers/girl_trainer.png');
  await extractCleanPaddedSprite(boyGirlSheet, Q_BL, 'public/sprites/trainers/cooltrainer_boy.png');
  await extractCleanPaddedSprite(boyGirlSheet, Q_BR, 'public/sprites/trainers/cooltrainer_girl.png');

  // 16. PHASE 3 CUSTOM ITEM ICONS — Mk-II Ultra Ball, Phantom Master-Snag, Smoke Bomb, Ramen & Shard
  const itemsSheet2 = path.join(brainDir, 'rpg_items_sheet_2x2_1796108323615.jpg');
  await extractCleanPaddedSprite(itemsSheet2, Q_TL, 'public/sprites/items/snag_ball_ultra.png');
  await extractCleanPaddedSprite(itemsSheet2, Q_TR, 'public/sprites/items/snag_ball_phantom.png');
  await extractCleanPaddedSprite(itemsSheet2, Q_BL, 'public/sprites/items/smoke_bomb.png', { stripSmallIslandsUnder: 25 });
  await extractCleanPaddedSprite(itemsSheet2, Q_BR, 'public/sprites/items/rocket_ramen.png', { stripSmallIslandsUnder: 25 });

  // 17. PHASE 3 POKÉCENTER MIDNIGHT RAID BACKDROP
  const pcBg = path.join(brainDir, 'healing_center_heist_bg_1796108326203.jpg');
  if (fs.existsSync(pcBg)) {
    await sharp(pcBg).resize(1280, 720, { fit: 'cover' }).jpeg({ quality: 88 }).toFile(path.join(rootDir, 'public/assets/pokecenter_raid_bg.jpg'));
    console.log('✓ Saved public/assets/pokecenter_raid_bg.jpg');
  }

  console.log('\n🎉 Successfully extracted, defringed, cropped, and padded ALL 60 sprites & backdrops!');
}

runAll().catch((err) => {
  console.error(err);
  process.exit(1);
});
