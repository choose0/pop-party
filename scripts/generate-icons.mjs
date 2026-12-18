import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';

const root = process.cwd();
const fullSvgPath = path.join(root, 'public', 'icon.svg');
const fullSvgBuf = fs.readFileSync(fullSvgPath);

// Transparent foreground SVG scaled to ~72% inside 512x512 safe zone for Android adaptive icons
const foregroundSvg = `
<svg viewBox="0 0 512 512" width="512" height="512" xmlns="http://www.w3.org/2000/svg">
  <g transform="translate(72, 72) scale(0.72)">
    <g transform="rotate(11 324 235)">
      <path d="M324 328 C324 360, 344 378, 330 408 C318 432, 332 450, 326 462" fill="none" stroke="#1C1B29" stroke-width="11" stroke-linecap="round" />
      <path d="M312 322 L336 322 L329 336 L319 336 Z" fill="#FFD23F" stroke="#1C1B29" stroke-width="10" stroke-linejoin="round" />
      <path d="M324 124 C382 124, 418 168, 418 224 C418 276, 374 322, 324 322 C274 322, 230 276, 230 224 C230 168, 266 124, 324 124 Z" fill="#FFD23F" stroke="#1C1B29" stroke-width="14" stroke-linejoin="round" />
      <path d="M372 174 C380 194, 382 214, 377 232" fill="none" stroke="#FFFFFF" stroke-width="12" stroke-linecap="round" opacity="0.85" />
    </g>
    <g transform="rotate(-8 202 232)">
      <path d="M202 346 C202 378, 182 398, 200 428 C214 450, 198 466, 204 478" fill="none" stroke="#1C1B29" stroke-width="12" stroke-linecap="round" />
      <path d="M188 340 L216 340 L207 355 L197 355 Z" fill="#FF4F5E" stroke="#1C1B29" stroke-width="10" stroke-linejoin="round" />
      <path d="M202 108 C272 108, 314 160, 314 226 C314 288, 264 340, 202 340 C140 340, 90 288, 90 226 C90 160, 132 108, 202 108 Z" fill="#FF4F5E" stroke="#1C1B29" stroke-width="15" stroke-linejoin="round" />
      <path d="M138 172 C130 194, 128 216, 134 236" fill="none" stroke="#FFFFFF" stroke-width="14" stroke-linecap="round" opacity="0.92" />
      <circle cx="152" cy="150" r="7" fill="#FFFFFF" opacity="0.92" />
    </g>
  </g>
</svg>`;
const fgBuf = Buffer.from(foregroundSvg);

async function run() {
  // PWA / Apple icons
  await sharp(fullSvgBuf).resize(192, 192).png().toFile(path.join(root, 'public', 'icon-192.png'));
  await sharp(fullSvgBuf).resize(512, 512).png().toFile(path.join(root, 'public', 'icon-512.png'));
  await sharp(fullSvgBuf).resize(180, 180).png().toFile(path.join(root, 'public', 'apple-touch-icon.png'));

  // Android mipmaps
  const densities = [
    { dir: 'mipmap-mdpi', launcher: 48, fg: 108 },
    { dir: 'mipmap-hdpi', launcher: 72, fg: 162 },
    { dir: 'mipmap-xhdpi', launcher: 96, fg: 216 },
    { dir: 'mipmap-xxhdpi', launcher: 144, fg: 324 },
    { dir: 'mipmap-xxxhdpi', launcher: 192, fg: 432 },
  ];

  const resDir = path.join(root, 'android', 'app', 'src', 'main', 'res');
  for (const d of densities) {
    const outDir = path.join(resDir, d.dir);
    if (!fs.existsSync(outDir)) continue;
    await sharp(fullSvgBuf).resize(d.launcher, d.launcher).png().toFile(path.join(outDir, 'ic_launcher.png'));
    await sharp(fullSvgBuf).resize(d.launcher, d.launcher).png().toFile(path.join(outDir, 'ic_launcher_round.png'));
    await sharp(fgBuf).resize(d.fg, d.fg).png().toFile(path.join(outDir, 'ic_launcher_foreground.png'));
  }

  console.log('Generated all PWA and Android launcher icons successfully.');
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
