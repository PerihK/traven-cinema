// Конвертирует assets-raw/** (jpg/png/webp) → public/img/** в WebP нужных ширин.
// Если исходника нет — использует fallback, чтобы сайт собирался, пока догенерируются картинки.
import sharp from 'sharp';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const root = path.resolve(import.meta.dirname, '..');
const RAW = path.join(root, 'assets-raw');
const OUT = path.join(root, 'public', 'img');

const find = (group, name) => {
  for (const ext of ['png', 'jpg', 'jpeg', 'webp']) {
    const p = path.join(RAW, group, `${name}.${ext}`);
    if (fs.existsSync(p)) return p;
  }
  return null;
};

// [group, name, widths, fallback [group,name]]
const jobs = [
  ['seasons', 'winter', [1920, 1280]],
  ['seasons', 'summer', [1920, 1280]],
  ['seasons', 'autumn', [1920, 1280]],
  ['seasons', 'spring', [1920, 1280], ['seasons', 'summer']],
  ...[1, 2, 3, 4].flatMap((n) => [
    ['projects', `p${n}-after`, [1280, 720, 480]],
    ['projects', `p${n}-before`, [1280, 720], ['projects', `p${n}-after`], 'before'],
  ]),
  ['atmo', 'forest', [1600, 800]],
  ['atmo', 'nursery', [1600, 800]],
  ['atmo', 'hands', [800]],
  ['atmo', 'plan', [800]],
  ['atmo', 'night', [1600, 800], ['seasons', 'winter']],
  ['atmo', 'stone', [800], ['projects', 'p2-after']],
  ['atmo', 'macro', [800], ['atmo', 'forest']],
  ...['thuja', 'juniper', 'mugo', 'larch', 'spruce', 'hydrangea', 'physocarpus', 'cornus', 'spiraea', 'malus', 'miscanthus', 'hosta'].map((id) => ['plants', id, [600, 300], ['plants', 'thuja'], 'plant']),
];

fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(OUT, { recursive: true });
const placeholders = [];
for (const [group, name, widths, fb, kind] of jobs) {
  let src = find(group, name);
  let isFallback = false;
  if (!src && fb) { src = find(...fb); isFallback = true; }
  if (!src) { console.warn('MISSING', group, name); continue; }
  if (isFallback) placeholders.push(`${group}/${name}`);
  fs.mkdirSync(path.join(OUT, group), { recursive: true });
  for (const w of widths) {
    let img = sharp(src).resize({ width: w, withoutEnlargement: true });
    if (isFallback && kind === 'before') {
      // временная заглушка «до»: обесцвеченный, плоский, «пасмурный» кадр
      img = img.modulate({ saturation: 0.05, brightness: 0.9 }).linear(0.6, 40).blur(1.2);
    }
    if (isFallback && kind === 'plant') img = img.modulate({ saturation: 0.15, brightness: 0.55 }).blur(6);
    await img.webp({ quality: w >= 1280 ? 80 : 78, effort: 5 }).toFile(path.join(OUT, group, `${name}-${w}.webp`));
  }
}
// OG-картинка
const og = find('seasons', 'winter');
if (og) await sharp(og).resize(1200, 630, { fit: 'cover' }).jpeg({ quality: 82 }).toFile(path.join(OUT, 'og.jpg'));
// видео (если есть): assets-raw/video/*.mp4 → сжимаем через AVFoundation (1440×810, H.264, без звука, faststart) → public/video/
const videos = [];
const vdir = path.join(RAW, 'video');
const vout = path.join(root, 'public', 'video');
const compressor = path.join(root, 'scripts', 'compress-video.swift');
if (fs.existsSync(vdir)) {
  fs.mkdirSync(vout, { recursive: true });
  for (const f of fs.readdirSync(vdir).sort()) {
    if (!/\.mp4$/i.test(f)) continue;
    const src = path.join(vdir, f);
    const dst = path.join(vout, f.toLowerCase());
    const needEncode = !fs.existsSync(dst) || fs.statSync(src).mtimeMs > fs.statSync(dst).mtimeMs;
    if (needEncode) {
      if (process.platform === 'darwin' && fs.existsSync(compressor)) {
        execFileSync('swift', [compressor, src, dst, '1440', '810', '2800000'], { stdio: 'inherit' });
      } else {
        fs.copyFileSync(src, dst);
      }
    }
    videos.push(f.toLowerCase().replace(/\.mp4$/i, ''));
  }
  for (const tmp of fs.readdirSync(vout)) if (/\.sb-/.test(tmp)) fs.rmSync(path.join(vout, tmp), { force: true });
}
fs.writeFileSync(path.join(OUT, 'media.json'), JSON.stringify({ placeholders, videos }, null, 2));
const old = path.join(OUT, 'placeholders.json'); if (fs.existsSync(old)) fs.rmSync(old);
console.log('done. placeholders:', placeholders.length ? placeholders.join(', ') : 'none');
