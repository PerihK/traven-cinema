// Герой: WebGL-переход между сезонами (органическое «растворение» по шуму) + частицы погоды.
import { gsap } from 'gsap';

const VERT = `
attribute vec2 p;
varying vec2 vUv;
void main(){ vUv = p*0.5+0.5; gl_Position = vec4(p,0.,1.); }`;

const FRAG = `
precision highp float;
varying vec2 vUv;
uniform sampler2D uA; uniform sampler2D uB;
uniform vec2 uRes; uniform vec2 uImg;
uniform float uP; uniform float uT; uniform vec2 uM; uniform float uZoom;
uniform float uGA; uniform float uGB;

float hash(vec2 p){ return fract(sin(dot(p, vec2(127.1,311.7)))*43758.5453); }
float noise(vec2 p){ vec2 i=floor(p), f=fract(p); vec2 u=f*f*(3.-2.*f);
  return mix(mix(hash(i),hash(i+vec2(1,0)),u.x), mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),u.x), u.y); }
float fbm(vec2 p){ float v=0., a=.5; for(int i=0;i<5;i++){ v+=a*noise(p); p*=2.03; a*=.5; } return v; }

vec2 cover(vec2 uv){
  float rs = uRes.x/uRes.y, ri = uImg.x/uImg.y;
  vec2 s = rs < ri ? vec2(rs/ri, 1.) : vec2(1., ri/rs);
  vec2 o = (1.-s)*.5;
  return uv*s + o;
}
vec3 spring(vec3 c){ // временный «весенний» грейд для заглушки
  float l = dot(c, vec3(.299,.587,.114));
  c = mix(vec3(l), c, 1.15);
  c *= vec3(1.02, 1.08, 1.0);
  c = c*0.86 + 0.1;
  return c;
}
void main(){
  vec2 uv = vUv; uv.y = 1.-uv.y;
  vec2 c = uv - .5;
  c /= uZoom;
  c += uM * 0.012;
  vec2 base = cover(c + .5);

  float n = fbm(uv*vec2(3.2, 2.4) + vec2(uT*0.04, -uT*0.03));
  float edgeP = uP*1.4 - 0.2;
  float m = smoothstep(n-0.12, n+0.12, edgeP);
  float edge = 1. - abs(m*2.-1.);
  vec2 warp = (vec2(n, fbm(uv*4.+3.)) - .5) * .06 * edge;

  vec3 a = texture2D(uA, base + warp).rgb;
  vec3 b = texture2D(uB, base - warp).rgb;
  if(uGA > .5) a = spring(a);
  if(uGB > .5) b = spring(b);
  vec3 col = mix(a, b, m);
  col += vec3(1., .78, .45) * pow(edge, 3.) * .35;

  // киношный грейд + виньетка
  float vig = smoothstep(1.15, .25, length((vUv-.5)*vec2(1.1,1.)));
  col *= mix(.72, 1., vig);
  col = pow(col, vec3(1.04));
  gl_FragColor = vec4(col, 1.);
}`;

export function initHero({ seasons, springPlaceholder, videos = [], onSeason }) {
  const hero = document.querySelector('.hero');
  const canvas = hero.querySelector('.hero__gl');
  const fx = hero.querySelector('.hero__fx');
  const fallback = hero.querySelector('.hero__fallback');
  const buttons = [...hero.querySelectorAll('.season')];
  const note = hero.querySelector('.seasons__note');
  const isMobile = matchMedia('(max-width: 959px)').matches;
  const imgW = isMobile ? 1280 : 1920;

  const month = new Date().getMonth();
  const startId = month <= 1 || month === 11 ? 'winter' : month <= 4 ? 'spring' : month <= 7 ? 'summer' : 'autumn';
  let current = seasons.findIndex((s) => s.id === startId);
  if (current < 0) current = 0;

  const urls = seasons.map((s) => `img/seasons/${s.id}-${imgW}.webp`);
  const images = urls.map((u) => { const im = new Image(); im.decoding = 'async'; im.src = u; return im; });
  fallback.src = urls[current];
  // живые видео-петли (если есть) — подменяют статичный кадр, как только готовы
  const vids = seasons.map((s) => {
    if (!videos.includes(s.id)) return null;
    const v = document.createElement('video');
    v.muted = true; v.loop = true; v.playsInline = true; v.preload = 'auto';
    v.setAttribute('muted', ''); v.setAttribute('playsinline', '');
    v.src = `video/${s.id}.mp4`;
    return v;
  });
  const vidTex = seasons.map(() => null);

  // ---- WebGL ----
  let gl, prog, texs = [], U = {}, glOk = false;
  const state = { p: 0, from: current, to: current, zoom: 1.08, mx: 0, my: 0, tmx: 0, tmy: 0 };

  try {
    gl = canvas.getContext('webgl', { antialias: false, alpha: false, premultipliedAlpha: false, powerPreference: 'high-performance' });
    if (gl) {
      const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); return o; };
      prog = gl.createProgram();
      gl.attachShader(prog, sh(gl.VERTEX_SHADER, VERT));
      gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FRAG));
      gl.linkProgram(prog);
      if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error('link');
      gl.useProgram(prog);
      const buf = gl.createBuffer();
      gl.bindBuffer(gl.ARRAY_BUFFER, buf);
      gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
      const loc = gl.getAttribLocation(prog, 'p');
      gl.enableVertexAttribArray(loc);
      gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
      ['uA', 'uB', 'uRes', 'uImg', 'uP', 'uT', 'uM', 'uZoom', 'uGA', 'uGB'].forEach((n) => (U[n] = gl.getUniformLocation(prog, n)));
      gl.uniform1i(U.uA, 0);
      gl.uniform1i(U.uB, 1);
      texs = images.map(() => null);
      glOk = true;
    }
  } catch (e) {
    console.warn('WebGL off', e);
    glOk = false;
  }

  const videoTex = (i) => {
    const v = vids[i];
    if (!glOk || !v || v.readyState < 2) return null;
    if (!vidTex[i]) {
      const t = gl.createTexture();
      gl.bindTexture(gl.TEXTURE_2D, t);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
      vidTex[i] = t;
    }
    gl.bindTexture(gl.TEXTURE_2D, vidTex[i]);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, v);
    return vidTex[i];
  };
  const syncVideos = () => vids.forEach((v, i) => { if (!v) return; if (i === state.from || i === state.to) { if (v.paused) v.play().catch(() => {}); } else if (!v.paused) v.pause(); });

  const upload = (i) => {
    if (!glOk || texs[i] || !images[i].complete || !images[i].naturalWidth) return;
    const t = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, images[i]);
    texs[i] = t;
  };

  const dpr = Math.min(window.devicePixelRatio || 1, isMobile ? 1.6 : 1.5);
  const resize = () => {
    const w = hero.clientWidth, h = hero.clientHeight;
    canvas.width = Math.round(w * dpr); canvas.height = Math.round(h * dpr);
    fx.width = Math.round(w * Math.min(dpr, 1.5)); fx.height = Math.round(h * Math.min(dpr, 1.5));
    if (glOk) gl.viewport(0, 0, canvas.width, canvas.height);
  };
  resize();
  window.addEventListener('resize', resize);

  // ---- частицы ----
  const ctx = fx.getContext('2d');
  const N = isMobile ? 46 : 90;
  let parts = [];
  const kinds = { winter: 'snow', spring: 'petal', summer: 'pollen', autumn: 'leaf' };
  const spawn = (kind, initial) => {
    const W = fx.width, H = fx.height, s = Math.min(dpr, 1.5);
    const z = Math.random();
    const p = { kind, x: Math.random() * W, y: initial ? Math.random() * H : -20 * s, z, life: 0, a: 0, rot: Math.random() * 6.28, vr: (Math.random() - 0.5) * 0.04, ph: Math.random() * 6.28 };
    if (kind === 'snow') { p.r = (0.8 + z * 2.6) * s; p.vy = (0.35 + z * 1.1) * s; p.vx = (Math.random() - 0.5) * 0.3 * s; }
    if (kind === 'petal') { p.r = (3 + z * 5) * s; p.vy = (0.4 + z * 0.8) * s; p.vx = (0.3 + Math.random() * 0.6) * s; }
    if (kind === 'pollen') { p.r = (0.8 + z * 2) * s; p.vy = -(0.08 + z * 0.25) * s; p.vx = (Math.random() - 0.5) * 0.2 * s; if (!initial) p.y = H + 10; }
    if (kind === 'leaf') { p.r = (4 + z * 7) * s; p.vy = (0.6 + z * 1.0) * s; p.vx = (0.2 + Math.random() * 0.8) * s; p.hue = 22 + Math.random() * 22; }
    return p;
  };
  let kind = kinds[seasons[current].id];
  parts = Array.from({ length: N }, () => spawn(kind, true));

  const drawPart = (p) => {
    ctx.globalAlpha = p.a * (0.35 + p.z * 0.65);
    if (p.kind === 'snow') {
      ctx.fillStyle = '#fff';
      ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 6.283); ctx.fill();
    } else if (p.kind === 'pollen') {
      const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.r * 4);
      g.addColorStop(0, 'rgba(255,224,150,1)'); g.addColorStop(1, 'rgba(255,200,110,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(p.x, p.y, p.r * 4, 0, 6.283); ctx.fill();
    } else {
      ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot);
      ctx.scale(1, Math.abs(Math.sin(p.ph)) * 0.7 + 0.3);
      if (p.kind === 'petal') { ctx.fillStyle = '#f7d9e0'; ctx.beginPath(); ctx.ellipse(0, 0, p.r, p.r * 0.6, 0, 0, 6.283); ctx.fill(); }
      else {
        ctx.fillStyle = `hsl(${p.hue},75%,48%)`;
        ctx.beginPath(); ctx.moveTo(-p.r, 0); ctx.quadraticCurveTo(0, -p.r * 0.7, p.r, 0); ctx.quadraticCurveTo(0, p.r * 0.7, -p.r, 0); ctx.fill();
      }
      ctx.restore();
    }
  };

  const tick = (t) => {
    const W = fx.width, H = fx.height;
    ctx.clearRect(0, 0, W, H);
    for (let i = 0; i < parts.length; i++) {
      const p = parts[i];
      p.life++;
      p.ph += 0.03;
      p.rot += p.vr;
      p.x += p.vx + Math.sin(p.ph) * 0.4 * (p.kind === 'snow' ? 0.6 : 1) + state.mx * p.z * 0.6;
      p.y += p.vy;
      const target = p.dead ? 0 : 1;
      p.a += (target - p.a) * 0.03;
      if (p.dead && p.a < 0.02) { parts[i] = spawn(kind, false); continue; }
      if (p.y > H + 30 || p.y < -40 || p.x > W + 40 || p.x < -40) { parts[i] = spawn(kind, false); continue; }
      drawPart(p);
    }
    ctx.globalAlpha = 1;
  };

  // ---- рендер ----
  let raf, visible = true, t0 = performance.now();
  const render = () => {
    raf = requestAnimationFrame(render);
    if (!visible) return;
    const t = (performance.now() - t0) / 1000;
    state.mx += (state.tmx - state.mx) * 0.05;
    state.my += (state.tmy - state.my) * 0.05;
    if (glOk) {
      upload(state.from); upload(state.to);
      if (texs[state.from] && texs[state.to]) {
        if (!hero.classList.contains('gl-ready')) hero.classList.add('gl-ready');
        gl.activeTexture(gl.TEXTURE0);
        if (!videoTex(state.from)) gl.bindTexture(gl.TEXTURE_2D, texs[state.from]);
        gl.activeTexture(gl.TEXTURE1);
        if (!videoTex(state.to)) gl.bindTexture(gl.TEXTURE_2D, texs[state.to]);
        const im = images[state.to];
        gl.uniform2f(U.uRes, canvas.width, canvas.height);
        gl.uniform2f(U.uImg, im.naturalWidth, im.naturalHeight);
        gl.uniform1f(U.uP, state.p);
        gl.uniform1f(U.uT, t);
        gl.uniform2f(U.uM, state.mx, state.my);
        gl.uniform1f(U.uZoom, state.zoom + Math.sin(t * 0.08) * 0.015);
        gl.uniform1f(U.uGA, springPlaceholder && seasons[state.from].id === 'spring' ? 1 : 0);
        gl.uniform1f(U.uGB, springPlaceholder && seasons[state.to].id === 'spring' ? 1 : 0);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      }
    }
    tick(t);
  };
  render();

  new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (!visible) vids.forEach((v) => v && v.pause()); else syncVideos(); }).observe(hero);
  syncVideos();

  if (matchMedia('(hover: hover)').matches) {
    window.addEventListener('pointermove', (e) => {
      state.tmx = (e.clientX / innerWidth - 0.5) * 2;
      state.tmy = (e.clientY / innerHeight - 0.5) * 2;
    });
  }

  // ---- переключение ----
  let busy = false, auto = true, autoTween;
  const setActive = (i) => {
    buttons.forEach((b, j) => { b.classList.toggle('is-active', j === i); b.setAttribute('aria-selected', j === i); });
    note.textContent = seasons[i].note;
    gsap.fromTo(note, { opacity: 0, y: 6 }, { opacity: 1, y: 0, duration: 0.6 });
    fallback.alt = `Сад бюро ТРАВЕНЬ: ${seasons[i].label.toLowerCase()}`;
  };
  const go = (i) => {
    if (i === state.to || busy) return;
    busy = true;
    state.from = state.to; state.to = i; state.p = 0;
    if (!glOk) fallback.src = urls[i];
    parts.forEach((p) => (p.dead = true));
    kind = kinds[seasons[i].id];
    setActive(i);
    syncVideos();
    onSeason?.(seasons[i]);
    gsap.to(state, { p: 1, duration: 2.2, ease: 'power2.inOut', onComplete: () => { state.from = i; busy = false; syncVideos(); } });
    gsap.fromTo(state, { zoom: 1.12 }, { zoom: 1.08, duration: 2.6, ease: 'power3.out' });
  };

  const bars = buttons.map((b) => b.querySelector('.season__bar'));
  const runAuto = () => {
    bars.forEach((b) => gsap.set(b, { scaleX: 0 }));
    if (!auto) { gsap.set(bars[state.to], { scaleX: 1 }); return; }
    autoTween = gsap.to(bars[state.to], { scaleX: 1, duration: 6.5, ease: 'none', onComplete: () => { go((state.to + 1) % seasons.length); runAuto(); } });
  };
  buttons.forEach((b, i) => b.addEventListener('click', () => {
    auto = false; autoTween?.kill();
    go(i);
    bars.forEach((bb, j) => gsap.to(bb, { scaleX: j === i ? 1 : 0, duration: 0.6, ease: 'power3.out' }));
  }));
  setActive(current);

  return {
    ready: () => new Promise((res) => {
      const im = images[current];
      if (im.complete && im.naturalWidth) return res();
      im.onload = im.onerror = () => res();
    }),
    start: () => runAuto(),
  };
}
