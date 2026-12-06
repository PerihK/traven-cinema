import { defineConfig } from 'vite';
import fs from 'node:fs';
import path from 'node:path';

// Пишет список всех файлов сборки для service worker → сайт работает офлайн после первой загрузки.
const precache = () => ({
  name: 'precache-list',
  apply: 'build',
  closeBundle() {
    const dist = path.resolve('dist');
    const out = [];
    const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).forEach((f) => {
      const p = path.join(d, f.name);
      if (f.isDirectory()) walk(p);
      else if (
        !/\.(map|DS_Store|woff|mp4)$/.test(f.name) &&
        !/(greek|vietnamese|latin-ext|cyrillic-ext)/.test(f.name) &&
        !/^(sw\.js|og\.jpg|icon-512\.png|icon-192\.png|apple-touch-icon\.png)$/.test(f.name)
      ) out.push(path.relative(dist, p).split(path.sep).join('/'));
    });
    walk(dist);
    const version = Date.now().toString(36);
    fs.writeFileSync(path.join(dist, 'precache.json'), JSON.stringify({ version, files: ['./', ...out] }));
  },
});

export default defineConfig({
  base: './',
  build: { assetsInlineLimit: 0, target: 'es2022' },
  plugins: [precache()],
});
