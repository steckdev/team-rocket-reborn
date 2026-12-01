import fs from 'fs';
import path from 'path';
import sharp from 'sharp';
import { fileURLToPath } from 'url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.join(__dirname, '..');

// Border-seeded flood-fill background removal (preserves internal white eyes, teeth, berets, coats!)
async function defringeQuadrant(imgPath, quadrant, outPath, minThreshold = 42, maxThreshold = 105) {
  const meta = await sharp(imgPath).metadata();
  const halfW = Math.floor(meta.width / 2);
  const halfH = Math.floor(meta.height / 2);

  const left = quadrant.col * halfW;
  const top = quadrant.row * halfH;

  const { data, info } = await sharp(imgPath)
    .extract({ left, top, width: halfW, height: halfH })
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });

  const w = info.width;
  const h = info.height;
  const visited = new Uint8Array(w * h);
  const queue = [];

  const getDist = (x, y) => {
    const idx = (y * w + x) * 4;
    return Math.hypot(255 - data[idx], 255 - data[idx + 1], 255 - data[idx + 2]);
  };

  for (let x = 0; x < w; x++) {
    if (getDist(x, 0) < minThreshold) { visited[x] = 1; queue.push(x, 0); }
    if (getDist(x, h - 1) < minThreshold) { visited[(h - 1) * w + x] = 1; queue.push(x, h - 1); }
  }
  for (let y = 0; y < h; y++) {
    if (!visited[y * w] && getDist(0, y) < minThreshold) { visited[y * w] = 1; queue.push(0, y); }
    if (!visited[y * w + w - 1] && getDist(w - 1, y) < minThreshold) { visited[y * w + w - 1] = 1; queue.push(w - 1, y); }
  }

  let head = 0;
  while (head < queue.length) {
    const cx = queue[head++];
    const cy = queue[head++];
    const neighbors = [
      [cx - 1, cy],
      [cx + 1, cy],
      [cx, cy - 1],
      [cx, cy + 1]
    ];
    for (const [nx, ny] of neighbors) {
      if (nx < 0 || nx >= w || ny < 0 || ny >= h) continue;
      const nIdx = ny * w + nx;
      if (visited[nIdx]) continue;
      const d = getDist(nx, ny);
      if (d < maxThreshold) {
        visited[nIdx] = 1;
        if (d < minThreshold) {
          queue.push(nx, ny);
        }
      }
    }
  }

  for (let i = 0; i < w * h; i++) {
    if (visited[i]) {
      const idx = i * 4;
      const d = Math.hypot(255 - data[idx], 255 - data[idx + 1], 255 - data[idx + 2]);
      if (d < minThreshold) {
        data[idx + 3] = 0;
      } else {
        const t = (d - minThreshold) / (maxThreshold - minThreshold);
        data[idx + 3] = Math.round(255 * Math.min(1, Math.max(0, t * t * (3 - 2 * t))));
      }
    }
  }

  const trimmed = await sharp(data, { raw: { width: w, height: h, channels: 4 } })
    .trim()
    .resize(512, 512, { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } })
    .png()
    .toBuffer();

  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  fs.writeFileSync(outPath, trimmed);
  console.log(`✓ Extracted transparent sprite: ${path.relative(rootDir, outPath)}`);
}

async function run() {
  const brainDir = '/Users/tylersteck/.gemini/antigravity/brain/f54cd958-d218-4bbb-bd50-e356c0649c3f';

  // 1. Copy Key Art Banner
  await sharp(path.join(brainDir, 'team_rocket_reborn_key_art_v2_1796105500979.jpg'))
    .resize(1280, 720, { fit: 'cover' })
    .jpeg({ quality: 88 })
    .toFile(path.join(rootDir, 'public/home_banner.jpg'));
  console.log('✓ Saved public/home_banner.jpg');

  // 2. Operatives 2x2
  const opSheet = path.join(brainDir, 'villain_operatives_spritesheet_2x2_clean_1796105498621.jpg');
  await defringeQuadrant(opSheet, { row: 0, col: 0 }, path.join(rootDir, 'public/sprites/operatives/viper.png'));
  await defringeQuadrant(opSheet, { row: 0, col: 1 }, path.join(rootDir, 'public/sprites/operatives/bruiser.png'));
  await defringeQuadrant(opSheet, { row: 1, col: 0 }, path.join(rootDir, 'public/sprites/operatives/domino.png'));
  await defringeQuadrant(opSheet, { row: 1, col: 1 }, path.join(rootDir, 'public/sprites/operatives/rook.png'));

  // 3. Trainers 2x2
  const trSheet = path.join(brainDir, 'trainer_sprites_2x2_1796105483106.jpg');
  await defringeQuadrant(trSheet, { row: 0, col: 0 }, path.join(rootDir, 'public/sprites/trainers/bug_kid.png'));
  await defringeQuadrant(trSheet, { row: 0, col: 1 }, path.join(rootDir, 'public/sprites/trainers/old_man.png'));
  await defringeQuadrant(trSheet, { row: 1, col: 0 }, path.join(rootDir, 'public/sprites/trainers/rich_boy.png'));
  await defringeQuadrant(trSheet, { row: 1, col: 1 }, path.join(rootDir, 'public/sprites/trainers/ace_trainer.png'));

  // 4. Snag Items 2x2
  const itSheet = path.join(brainDir, 'snag_item_icons_2x2_1796105482615.jpg');
  await defringeQuadrant(itSheet, { row: 0, col: 0 }, path.join(rootDir, 'public/sprites/items/snag_ball.png'));
  await defringeQuadrant(itSheet, { row: 0, col: 1 }, path.join(rootDir, 'public/sprites/items/snag_vortex.png'));
  await defringeQuadrant(itSheet, { row: 1, col: 0 }, path.join(rootDir, 'public/sprites/items/disguise_kit.png'));
  await defringeQuadrant(itSheet, { row: 1, col: 1 }, path.join(rootDir, 'public/sprites/items/executive_crest.png'));
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
