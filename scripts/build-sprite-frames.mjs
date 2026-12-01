import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';

const ROOT = process.cwd();
const OUT_DIR = path.join(ROOT, 'public/sprites/sheets');
fs.mkdirSync(OUT_DIR, { recursive: true });

const FRAME_SIZE = 512;

/**
 * Transforms a single 512x512 padded sprite into a deformed/posed 512x512 frame
 * (squash/stretch, vertical hop/breathe, subtle rotation, and optional brightness pulse)
 * anchored cleanly near the character's feet so CSS steps() frame animation looks hand-animated!
 */
async function renderPoseFrame(inputPath, { dx = 0, dy = 0, scaleX = 1, scaleY = 1, angle = 0, brightness = 1 }) {
  const targetW = Math.max(64, Math.round(FRAME_SIZE * scaleX));
  const targetH = Math.max(64, Math.round(FRAME_SIZE * scaleY));

  let pipeline = sharp(inputPath).ensureAlpha().resize(targetW, targetH, {
    fit: 'fill',
    kernel: sharp.kernel.lanczos3
  });

  if (brightness !== 1) {
    pipeline = pipeline.modulate({ brightness });
  }

  if (angle !== 0) {
    pipeline = pipeline.rotate(angle, { background: { r: 0, g: 0, b: 0, alpha: 0 } });
  }

  const transformedBuf = await pipeline.png().toBuffer();
  const meta = await sharp(transformedBuf).metadata();
  const w = meta.width || targetW;
  const h = meta.height || targetH;

  // Center horizontally + anchor near bottom (feet stay planted unless hopping!)
  const left = Math.round((FRAME_SIZE - w) / 2 + dx);
  const top = Math.round(FRAME_SIZE - h - Math.round((FRAME_SIZE - targetH) * 0.12) + dy);

  // Crop transformed buffer if it exceeds 512x512 bounds
  const extractLeft = Math.max(0, -left);
  const extractTop = Math.max(0, -top);
  const pasteLeft = Math.max(0, left);
  const pasteTop = Math.max(0, top);
  const extractW = Math.min(w - extractLeft, FRAME_SIZE - pasteLeft);
  const extractH = Math.min(h - extractTop, FRAME_SIZE - pasteTop);

  const croppedPiece = await sharp(transformedBuf)
    .extract({ left: extractLeft, top: extractTop, width: extractW, height: extractH })
    .png()
    .toBuffer();

  return sharp({
    create: {
      width: FRAME_SIZE,
      height: FRAME_SIZE,
      channels: 4,
      background: { r: 0, g: 0, b: 0, alpha: 0 }
    }
  })
    .composite([{ input: croppedPiece, left: pasteLeft, top: pasteTop }])
    .png()
    .toBuffer();
}

async function buildHorizontalStrip(outName, frames) {
  const totalWidth = frames.length * FRAME_SIZE;
  const composites = frames.map((buf, idx) => ({
    input: buf,
    left: idx * FRAME_SIZE,
    top: 0
  }));

  const outPath = path.join(OUT_DIR, outName);
  await sharp({
    create: {
      width: totalWidth,
      height: FRAME_SIZE,
      channels: 4,
      background: { r: 0, g: 0, b: 0, alpha: 0 }
    }
  })
    .composite(composites)
    .png({ compressionLevel: 9 })
    .toFile(outPath);

  console.log(`✔ Built ${frames.length}-frame sprite strip (${totalWidth}x${FRAME_SIZE}): public/sprites/sheets/${outName}`);
}

async function main() {
  // 1. Playable Operatives — 4-frame Villain Idle / Battle Ready Stance Strips (2048x512)
  const operatives = ['viper', 'bruiser', 'domino', 'rook', 'rocket_grunt_meowth'];
  const operativePoses = [
    { dx: 0, dy: 0, scaleX: 1.0, scaleY: 1.0, angle: 0, brightness: 1.0 },
    { dx: 0, dy: -9, scaleX: 0.985, scaleY: 1.028, angle: -1.6, brightness: 1.05 },
    { dx: 2, dy: -5, scaleX: 1.01, scaleY: 1.012, angle: 1.8, brightness: 1.08 },
    { dx: 0, dy: 4, scaleX: 1.025, scaleY: 0.978, angle: 0, brightness: 1.0 }
  ];

  for (const op of operatives) {
    const src = path.join(ROOT, `public/sprites/operatives/${op}.png`);
    const frames = [];
    for (const pose of operativePoses) {
      frames.push(await renderPoseFrame(src, pose));
    }
    await buildHorizontalStrip(`operative_${op}_4f.png`, frames);
  }

  // 2. Wearable Disguises — 4-frame Comical Sneaky Street Waddle Strips (2048x512)
  const disguises = [
    'trenchcoat_mustache',
    'hollow_bush',
    'nurse_joy_scrubs',
    'ramen_vendor',
    'officer_jenny_hat',
    'silph_vip_suit',
    'crimson_eclipse_coat'
  ];
  const disguisePoses = [
    { dx: -5, dy: -6, scaleX: 0.99, scaleY: 1.02, angle: -3.2, brightness: 1.0 },
    { dx: 0, dy: 3, scaleX: 1.03, scaleY: 0.975, angle: 0, brightness: 1.03 },
    { dx: 5, dy: -6, scaleX: 0.99, scaleY: 1.02, angle: 3.2, brightness: 1.0 },
    { dx: 0, dy: 2, scaleX: 1.02, scaleY: 0.985, angle: 0, brightness: 1.0 }
  ];

  for (const dis of disguises) {
    const src = path.join(ROOT, `public/sprites/disguises/${dis}.png`);
    const frames = [];
    for (const pose of disguisePoses) {
      frames.push(await renderPoseFrame(src, pose));
    }
    await buildHorizontalStrip(`disguise_${dis}_4f.png`, frames);
  }

  // 3. Key Pursuit & Raid Boss Trainers — 4-frame Alert Patrol Strips (2048x512)
  const keyTrainers = ['real_officer_jenny', 'real_nurse_joy', 'boy_trainer', 'girl_trainer'];
  for (const tr of keyTrainers) {
    const src = path.join(ROOT, `public/sprites/trainers/${tr}.png`);
    const frames = [];
    for (const pose of operativePoses) {
      frames.push(await renderPoseFrame(src, pose));
    }
    await buildHorizontalStrip(`trainer_${tr}_4f.png`, frames);
  }

  // 4. 6-Frame Cybernetic Snag-Ball Capture & Lock Sequence (3072x512)
  const vortexSrc = path.join(ROOT, 'public/sprites/items/snag_vortex.png');
  const mk1Src = path.join(ROOT, 'public/sprites/items/snag_ball.png');
  const ultraSrc = path.join(ROOT, 'public/sprites/items/snag_ball_ultra.png');
  const phantomSrc = path.join(ROOT, 'public/sprites/items/snag_ball_phantom.png');

  for (const [key, ballSrc] of [
    ['mk1', mk1Src],
    ['ultra', ultraSrc],
    ['phantom', phantomSrc]
  ]) {
    const snagFrames = [
      await renderPoseFrame(vortexSrc, { scaleX: 0.92, scaleY: 0.92, angle: 0, brightness: 1.08 }),
      await renderPoseFrame(vortexSrc, { scaleX: 1.08, scaleY: 1.08, angle: 65, brightness: 1.18 }),
      await renderPoseFrame(ballSrc, { dy: 8, scaleX: 1.1, scaleY: 0.9, angle: 0, brightness: 1.12 }),
      await renderPoseFrame(ballSrc, { dx: -12, dy: -6, scaleX: 1.02, scaleY: 1.02, angle: -18, brightness: 1.05 }),
      await renderPoseFrame(ballSrc, { dx: 12, dy: -6, scaleX: 1.02, scaleY: 1.02, angle: 18, brightness: 1.05 }),
      await renderPoseFrame(ballSrc, { dx: 0, dy: 0, scaleX: 1.05, scaleY: 1.05, angle: 0, brightness: 1.2 })
    ];
    await buildHorizontalStrip(`snag_sequence_${key}_6f.png`, snagFrames);
  }

  console.log('\n🎉 All 19 multi-frame sprite sheets generated in public/sprites/sheets/!');
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
