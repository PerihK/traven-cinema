# Задание для Sol (Codex): догенерация картинок и видео для сайта «ТРАВЕНЬ»

Большая часть картинок уже готова (все 4 сезона героя, 4 «стало» проектов, все 12 студийных фото растений, лес, руки, питомник, стол архитектора, макро). Не хватило квоты только на **6 оставшихся фото** + **видео-петли**.

Папка проекта: `/Users/kiriw/Documents/ChatGPT/Свое дело/traven-landscape/`

**Как сдавать:** клади файлы в `assets-raw/<папка>/<имя>` ровно с такими именами (формат `png` или `jpg` — любой), потом запусти из папки проекта:
```bash
npm run deploy
```
(или локально без публикации: `npm run images && npm run build`).
Скрипт сам сконвертирует фото в WebP, подключит видео в WebGL-герой и секцию питомника, при появлении всех 4 фото «до» автоматически включит интерактивный слайдер «Было — стало» и обновит сайт на GitHub Pages (`https://perihk.github.io/traven-landscape/`).

Референсы для редактирования лежат в `assets-raw/_refs/` — их нужно **прикрепить** к запросу, где написано «REF».

Общий стиль для ВСЕХ картинок (добавляй в конец каждого промпта):

> Photoreal, shot on ARRI Alexa, Kodak Portra film look, subtle film grain, moody and luxurious, deep forest greens, warm low light, natural materials (Ural granite, corten steel, larch wood). Architecture-magazine quality. No text, no logos, no watermarks, no people.

---

## Приоритет 1 — 4 фото «Было» (включат слайдер до/после)

### 1–4. «Было» для 4 проектов → `assets-raw/projects/p1-before.png` … `p4-before.png` · 3:2
Для каждого прикрепи соответствующий `assets-raw/_refs/REF-pN-after.jpg`. Очень важно сохранить **тот же ракурс, здание и горизонт** — иначе слайдер «поедет».

**Для `p1-before.png`, `p2-before.png`, `p4-before.png`:**
```
Edit the attached image. Keep EXACTLY the same camera position, the same building/house, the same horizon and background. Remove the entire garden: show the bare site BEFORE landscaping — muddy clay soil, construction debris, a few pallets and bricks, tire tracks, sparse weeds, puddles, flat overcast grey daylight. No plants, no paths, no lights in the garden. Same aspect ratio (3:2).
```

**Для `p3-before.png` (терраса на крыше, REF: `REF-p3-after.jpg`):**
```
Edit the attached image. Keep EXACTLY the same camera position, the same right-side wall/parapet, glass railing, and the exact same lit Ekaterinburg city skyline at dusk. Remove the entire rooftop garden: show a bare concrete rooftop with grey waterproofing membrane, puddles, a few construction bags, no corten planters, no birch trees, no larch decking, no furniture, no garden lights. Same aspect ratio (3:2).
```

---

## Приоритет 2 — 2 атмосферных фото (сейчас временные замены)

### 5. Ночной сад (фон цитаты + карточка услуги «Свет и автополив») → `assets-raw/atmo/night.png` · 16:9
```
A modern private garden in the Urals at night with warm architectural landscape lighting: uplit pines and birches, glowing low path lights along a curving gravel path, a dark timber house with warm windows, light mist in the air, deep blue night sky. Very cinematic, calm. 16:9.
```

### 6. Камень (карточка услуги «Камень и мощение») → `assets-raw/atmo/stone.png` · 16:9
```
Close detail of a garden: Ural granite stepping stones set in moss and creeping thyme, a rusty corten steel edge, fallen golden larch needles, soft low evening side light. 16:9.
```

---

## Приоритет 3 — Видео-петли (синематик-эффект $20k)

Если у Sol есть image-to-video (Kling / Runway / Veo / Sora / Wan) — делаем живой первый экран и живую шапку питомника. Код сайта **уже готов**: как только `.mp4` появятся в `assets-raw/video/` и пройдёт `npm run images && npm run build`, видео автоматически подгрузятся в WebGL-шейдер переходов между сезонами и в фон блока питомника.

**Тех. требования ко всем:** MP4 (H.264, `yuv420p`, `faststart`), 1920×1080 (16:9), 5–8 сек, до 4–6 МБ на файл, **без резких движений камеры**, по возможности бесшовная петля, **без звука**. Главное (дом + лиственница) — в центре кадра: на телефоне видна центральная треть.
Класть в `assets-raw/video/`.

| файл | первый кадр (прикрепить) | промпт |
|---|---|---|
| `winter.mp4` | `assets-raw/seasons/winter.jpg` | `Static camera, almost imperceptible slow push-in. Gentle snowfall, fine snow drifting off larch branches, frosted grasses barely swaying, warm house windows softly glowing, blue hour. Seamless loop, cinematic, calm.` |
| `spring.mp4` | `assets-raw/seasons/spring.jpg` | `Static camera, very slow push-in. Light morning breeze, white blossom petals floating slowly in the air, tulips and alliums gently swaying, pale mist drifting among the pines. Seamless loop.` |
| `summer.mp4` | `assets-raw/seasons/summer.jpg` | `Static camera, very slow push-in. Golden hour, ornamental grasses swaying in a soft breeze, white hydrangeas gently moving, low mist drifting between the pines, floating pollen catching warm sunbeams. Seamless loop.` |
| `autumn.mp4` | `assets-raw/seasons/autumn.jpg` | `Static camera, very slow push-in. Amber larch needles drifting down slowly, morning fog moving gently, straw grasses swaying, a few red leaves tumbling across the gravel path. Seamless loop.` |
| `nursery.mp4` | `assets-raw/atmo/nursery.jpg` | `Slow cinematic drone glide forward over long geometric rows of conifers in black containers at sunrise, low morning mist, warm golden backlight, glass greenhouse in the distance.` |

---

## Промпт одной строкой для Sol

> Сгенерируй недостающие 6 картинок (и, если можешь, 5 видео-петель) по файлу `traven-landscape/SOL-PROMPTS.md`. Все остальные фото уже готовы — делай только то, что указано в этом файле. Строго соблюдай имена файлов и папки, прикладывай референсы из `assets-raw/_refs/` и `assets-raw/seasons/`, где указано. После генерации запусти в папке `traven-landscape`: `npm run deploy`.
