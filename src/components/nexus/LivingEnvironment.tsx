import { useEffect, useRef, useState } from 'react';
import { useStLouisWeather } from '@/services/stLouisWeather';
import { applyWeatherPreview, chicagoMinutes, forcedWeatherPreview, livingParticleLimit, solarMinutes, usesNightGrading, livingState } from '@/lib/livingEnvironment';
import { cityLightAlpha, cityLightLevels, exteriorNight, parseTimePreview } from '@/lib/cityLights';
import { previewGameWindow, stadiumActivity, useCardinalsHomeGames } from '@/services/cardinalsSchedule';
import { CITY_LIGHT_SPACE, type CityLight } from '@/data/rotundaCityLights';

type Scene = 'rotunda' | 'office' | 'stadium';
// Deterministic cloud field: band 0 = skylight sky, band 1 = the strip of sky above the skyline in the bay windows.
const SKY_CLOUDS = Array.from({ length: 16 }, (_, i) => ({ x: (i * .618) % 1, band: i % 5 < 3 ? 0 : 1, y: (i * .377) % 1, s: .75 + ((i * .29) % 1) * .6, v: .8 + ((i * .53) % 1) * .5, k: i % 3 }));
/** skyMask: alpha image aligned to the scene; when set, every sky effect (clouds, stars, rain, fog) is clipped to it. */
/** exteriorMask: alpha image of everything seen through the glass; it carries the full-exterior night grade and clips cityLights. */
const LIGHT_TINTS = ['255,214,150', '226,236,255', '255,186,110'];
const LIGHT_SCALE = 1.5;
// Busch Stadium in the 1376x768 rotunda still: bowl glow ellipses [cx, cy, rx, ry], floodlight banks on the roof rim, scoreboard panel.
const STADIUM_BOWL = [[92, 418, 66, 20], [206, 424, 38, 18], [381, 431, 36, 17]];
// Seating areas [x, y, w, h] shown floodlit at night by revealing the daylight still through the night grade.
const STADIUM_SEATS = [[30, 398, 118, 36], [172, 405, 68, 30], [348, 414, 68, 34]];
const STADIUM_FLOODS = [[40, 401], [58, 401], [77, 401], [96, 401], [115, 401], [134, 402], [180, 409], [199, 410], [218, 410], [235, 411], [356, 418], [374, 418], [392, 419], [408, 419]];
const STADIUM_BOARD = [358, 399, 28, 15];
export function LivingEnvironment({ scene, skyMask, exteriorMask, cityLights, still }: { scene: Scene; skyMask?: string; exteriorMask?: string; cityLights?: CityLight[]; still?: string }) {
  const weather = useStLouisWeather();
  const [clock, setClock] = useState(() => new Date());
  const canvas = useRef<HTMLCanvasElement>(null);
  const search = window.location.search;
  const forced = forcedWeatherPreview(search);
  const timePreview = parseTimePreview(search);
  const state = forced ?? (weather ? applyWeatherPreview(livingState(weather, clock, timePreview), search) : null);
  const lights = useRef<HTMLCanvasElement>(null), exterior = useRef<HTMLDivElement>(null);
  const forcedPhase = forced?.phase;
  const homeGames = useCardinalsHomeGames();
  const gamePreview = parseTimePreview(search, 'game');
  const sunrise = weather ? solarMinutes(weather.sunrise) : NaN, sunset = weather ? solarMinutes(weather.sunset) : NaN;
  // City-light cycle: every light fades on its own schedule from the St. Louis clock, redrawn every two seconds.
  useEffect(() => {
    const el = lights.current, ctx = el?.getContext('2d');
    if (!el || !ctx || !cityLights || !exteriorMask) return;
    const all = cityLights;
    const rise = Number.isFinite(sunrise) ? sunrise : 390, set = Number.isFinite(sunset) ? sunset : 1110;
    const S = LIGHT_SCALE;
    el.width = CITY_LIGHT_SPACE.width * S; el.height = CITY_LIGHT_SPACE.height * S;
    // Feathered copies of the stadium seating from the still, built once the (already cached) image is ready.
    let seats: HTMLCanvasElement[] = [];
    const photo = still ? new Image() : null;
    if (photo && still) {
      photo.onload = () => {
        const k = photo.naturalWidth / CITY_LIGHT_SPACE.width;
        seats = STADIUM_SEATS.map(([x, y, w, h]) => {
          const c = document.createElement('canvas'); c.width = w * S; c.height = h * S;
          const g = c.getContext('2d'); if (!g) return c;
          g.filter = 'blur(5px)'; g.fillRect(9, 9, c.width - 18, c.height - 18); g.filter = 'none';
          g.globalCompositeOperation = 'source-in'; g.drawImage(photo, x * k, y * k, w * k, h * k, 0, 0, c.width, c.height);
          return c;
        });
        paint();
      };
      photo.src = still;
    }
    function paint() {
      if (!ctx || !el || document.hidden) return;
      // A forced ?weather= phase without ?time= shows a representative moment of that phase.
      const minutes = timePreview ?? (forcedPhase ? { night: 22 * 60, dusk: set + 5, dawn: rise - 10, midday: 720 }[forcedPhase] : chicagoMinutes(new Date()));
      const levels = cityLightLevels(minutes, rise, set);
      if (exterior.current) exterior.current.style.opacity = String(.84 * exteriorNight(minutes, rise, set));
      ctx.clearRect(0, 0, el.width, el.height);
      const night = exteriorNight(minutes, rise, set), cityOn = levels.remain > 0 && levels.build > 0;
      // Game day: real Cardinals home games (or a ?game= preview) light the stadium on top of the city cycle.
      const preview = gamePreview != null ? [previewGameWindow(gamePreview)] : null;
      const live = preview ? Math.max(stadiumActivity(minutes, preview), stadiumActivity(minutes + 1440, preview))
        : timePreview == null && !forcedPhase ? stadiumActivity(Date.now() / 60000, homeGames) : 0;
      el.dataset.stadium = live.toFixed(2);
      const glow = (cx: number, cy: number, rx: number, ry: number, rgb: string, alpha: number) => {
        ctx.save(); ctx.translate(cx * S, cy * S); ctx.scale(rx * S, ry * S);
        const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
        g.addColorStop(0, `rgba(${rgb},${alpha})`); g.addColorStop(.55, `rgba(${rgb},${alpha * .5})`); g.addColorStop(1, `rgba(${rgb},0)`);
        ctx.fillStyle = g; ctx.fillRect(-1, -1, 2, 2); ctx.restore();
      };
      // Ordinary nights: a faint wash over the ballpark that is off by 1 AM.
      const ambient = cityOn ? levels.stadium * (1 - live) : 0;
      if (ambient > 0) { glow(136, 404, 104, 13, '255,236,205', .3 * ambient); glow(382, 417, 30, 9, '255,236,205', .3 * ambient); }
      if (live > 0) {
        // Warm bowl glow: prominent at night, subtle in daylight.
        ctx.globalAlpha = live * night * .92;
        seats.forEach((c, i) => ctx.drawImage(c, STADIUM_SEATS[i][0] * S, STADIUM_SEATS[i][1] * S));
        ctx.globalAlpha = 1;
        const bowl = live * (.1 + .22 * night);
        for (const [cx, cy, rx, ry] of STADIUM_BOWL) { glow(cx, cy - 9, rx * 1.5, ry * 2, '255,226,180', bowl * .7); glow(cx, cy, rx, ry, '255,240,212', bowl); }
      }
      if (cityOn)
      for (const [x, y, kind, on, off, tint] of all) {
        const a = cityLightAlpha(on, off, levels) * (kind === 0 ? 1 : levels.street);
        if (a <= .004) continue;
        const rgb = LIGHT_TINTS[tint];
        if (kind === 0) {
          ctx.fillStyle = `rgba(${rgb},${.16 * a})`; ctx.fillRect(x * S - 1.5, y * S - 1.5, 1.3 * S + 3, 1.1 * S + 3);
          ctx.fillStyle = `rgba(${rgb},${.9 * a})`; ctx.fillRect(x * S, y * S, 1.3 * S, 1.1 * S);
        } else if (kind === 1) {
          ctx.fillStyle = `rgba(255,226,170,${.18 * a})`; ctx.beginPath(); ctx.arc(x * S, y * S, 2.6 * S, 0, Math.PI * 2); ctx.fill();
          ctx.fillStyle = `rgba(255,236,200,${.92 * a})`; ctx.beginPath(); ctx.arc(x * S, y * S, .8 * S, 0, Math.PI * 2); ctx.fill();
        } else {
          ctx.fillStyle = `rgba(255,220,160,${.2 * a})`; ctx.fillRect(x * S - .6, y * S, 1.2, 4 * S);
        }
      }
      if (live > 0) {
        for (const [x, y] of STADIUM_FLOODS) {
          glow(x, y, 6 + 5 * night, 4 + 4 * night, '244,248,255', live * (.6 + .15 * night));
          ctx.fillStyle = `rgba(255,255,255,${live})`;
          for (const dx of [-1.7, 0, 1.7]) ctx.fillRect((x + dx) * S - 1.1, y * S - 1.1, 2.2, 2.2);
        }
        const [bx, by, bw, bh] = STADIUM_BOARD;
        glow(bx + bw / 2, by + bh / 2, bw * .8, bh, '120,170,255', live * (.1 + .2 * night));
        ctx.fillStyle = `rgba(52,96,190,${live * (.3 + .4 * night)})`; ctx.fillRect(bx * S, by * S, bw * S, bh * S);
        ctx.fillStyle = `rgba(255,246,225,${live * .85})`;
        for (let i = 0; i < 5; i++) ctx.fillRect((bx + 3 + i * 4.6) * S, (by + 3 + (i % 2) * 5) * S, 3 * S, 1.2 * S);
      }
    }
    paint();
    const timer = setInterval(paint, 2000);
    document.addEventListener('visibilitychange', paint);
    return () => { clearInterval(timer); document.removeEventListener('visibilitychange', paint); if (photo) photo.onload = null; };
  }, [cityLights, exteriorMask, still, sunrise, sunset, timePreview, forcedPhase, homeGames, gamePreview]);
  useEffect(() => {
    const timer = setInterval(() => { if (!document.hidden) setClock(new Date()); }, 10000);
    return () => clearInterval(timer);
  }, []);
  const phase = state?.phase, effect = state?.effect;
  useEffect(() => {
    const el = canvas.current;
    if (!el || !phase || !effect) return;
    const ctx = el.getContext('2d');
    if (!ctx) return;
    let width = 0, height = 0, frame = 0, time = 0, last = 0, visible = true;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    const colors = getComputedStyle(document.documentElement);
    const color = (name: string) => `hsl(${colors.getPropertyValue(name).trim()})`;
    const pale = color('--environment-pale'), cloud = color('--environment-cloud'), leaf = color('--environment-leaf');
    // Wind from the east pushes clouds west; otherwise they drift east.
    const drift = weather?.windDirection != null && Math.sin(weather.windDirection * Math.PI / 180) > 0 ? -1 : 1;
    const cloudColor = phase === 'night' ? 'rgb(150,166,204)' : effect === 'clear' ? '#fff' : phase === 'midday' ? 'rgb(214,219,226)' : 'rgb(236,214,200)';
    let sprites: HTMLCanvasElement[] = [];
    // Pre-blurred cloud sprites: built once per size so each frame is a handful of cheap drawImage calls.
    function buildSprites() {
      sprites = [0, 1, 2].map(k => {
        const c = document.createElement('canvas'), w = 320, h = 134; c.width = w; c.height = h;
        const g = c.getContext('2d'); if (!g) return c;
        g.filter = 'blur(11px)'; g.fillStyle = cloudColor; g.globalAlpha = .6;
        for (let j = 0; j < 8; j++) { const r = (j * .37 + k * .21) % 1; g.beginPath(); g.ellipse(w * (.2 + .6 * ((j * .618 + k * .3) % 1)), h * (.5 + .14 * Math.sin(j * 2.1 + k)), w * (.09 + .08 * r), h * (.16 + .1 * r), 0, 0, Math.PI * 2); g.fill(); }
        return c;
      });
    }
    function draw() {
      if (!ctx) return;
      ctx.clearRect(0, 0, width, height);
      const night = phase === 'night';
      if (skyMask) {
        // Masked scene: moon and stars first, then soft cloud sprites drifting across them at a clearly visible pace.
        const clear = effect === 'clear';
        if (night) {
          const sky = ctx.createLinearGradient(0, 0, 0, height * .52);
          sky.addColorStop(0, 'rgba(34,52,104,.34)'); sky.addColorStop(1, 'rgba(58,74,122,.22)');
          ctx.fillStyle = sky; ctx.fillRect(0, 0, width, height * .52);
          if (clear || effect === 'clouds') {
            ctx.fillStyle = pale;
            for (let i = 0; i < 90; i++) { ctx.globalAlpha = .35 + ((i * .37) % 1) * .5; ctx.beginPath(); ctx.arc(((i * .618) % 1) * width, ((i * .381) % 1) * height * .5, .6 + (i % 3) * .3, 0, Math.PI * 2); ctx.fill(); }
            const mx = width * .72, my = height * .12, mr = height * .016;
            const glow = ctx.createRadialGradient(mx, my, mr * .6, mx, my, mr * 5);
            glow.addColorStop(0, 'rgba(210,222,255,.35)'); glow.addColorStop(1, 'rgba(210,222,255,0)');
            ctx.globalAlpha = 1; ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(mx, my, mr * 5, 0, Math.PI * 2); ctx.fill();
            ctx.fillStyle = pale; ctx.globalAlpha = .92; ctx.beginPath(); ctx.arc(mx, my, mr, 0, Math.PI * 2); ctx.fill();
          }
        }
        const count = clear ? 9 : SKY_CLOUDS.length;
        ctx.globalAlpha = night ? (clear ? .6 : .7) : clear ? .88 : .94;
        for (let i = 0; i < count; i++) {
          const c = SKY_CLOUDS[i], sprite = sprites[c.k];
          if (!sprite) continue;
          const w = width * (c.band ? .1 : .19) * c.s, h = w * (c.band ? .3 : .42);
          const x = ((((c.x + drift * time * .006 * c.v) % 1.3) + 1.3) % 1.3 - .15) * width;
          const y = height * (c.band ? .392 + c.y * .085 : .015 + c.y * .2);
          ctx.drawImage(sprite, x - w / 2, y - h / 2, w, h);
        }
      } else {
      // Cloud ribbons stay in the upper part of the masked exterior, never across desks.
      if (effect !== 'clear' || !night) {
        ctx.filter = 'blur(18px)';
        ctx.fillStyle = cloud; ctx.globalAlpha = effect === 'fog' ? .28 : night ? .2 : .12;
        for (let i = 0; i < 5; i++) {
          const x = ((i * .27 + time * .004) % 1.5 - .25) * width;
          ctx.beginPath(); ctx.ellipse(x, height * (.08 + i % 2 * .09), width * .23, height * .075, 0, 0, Math.PI * 2); ctx.fill();
        }
      }
      ctx.filter = 'none';
      ctx.globalAlpha = 1;
      if (night && effect === 'clear') {
        ctx.fillStyle = pale; ctx.globalAlpha = .5;
        for (let i = 0; i < 24; i++) { ctx.beginPath(); ctx.arc(((i * .618) % 1) * width, ((i * .37) % .25) * height, 1, 0, Math.PI * 2); ctx.fill(); }
        ctx.globalAlpha = .25; ctx.beginPath(); ctx.arc(width * .72, height * .13, Math.min(width, height) * .035, 0, Math.PI * 2); ctx.fill();
      }
      }
      ctx.filter = 'none'; ctx.globalAlpha = 1;
      if (effect === 'rain' || effect === 'storm' || effect === 'snow') {
        ctx.strokeStyle = pale; ctx.fillStyle = pale; ctx.globalAlpha = .35;
        const count = livingParticleLimit(window.innerWidth);
        for (let i = 0; i < count; i++) {
          const x = ((i * .618 + time * .012) % 1) * width;
          const y = ((i * .381 + time * (effect === 'snow' ? .035 : .5)) % 1) * height;
          ctx.beginPath();
          if (effect === 'snow') { ctx.arc(x + Math.sin(time + i) * 8, y, 1.8, 0, Math.PI * 2); ctx.fill(); }
          else { ctx.moveTo(x, y); ctx.lineTo(x - 4, y + 18); ctx.stroke(); }
        }
        if (effect !== 'snow') {
          ctx.globalAlpha = .16;
          for (let i = 0; i < 10; i++) { ctx.beginPath(); ctx.ellipse(width * ((i * .618) % 1), height * ((i * .43) % 1), 2, 5, 0, 0, Math.PI * 2); ctx.stroke(); }
        }
      }
      if (effect === 'fog') {
        const haze = ctx.createLinearGradient(0, 0, 0, height);
        haze.addColorStop(0, 'transparent'); haze.addColorStop(.4, pale); haze.addColorStop(1, 'transparent');
        ctx.fillStyle = haze; ctx.globalAlpha = .12; ctx.fillRect(0, 0, width, height);
      }
      if (effect === 'storm' && !reduced.matches && time % 31 < .13 && time > 1) { ctx.fillStyle = pale; ctx.globalAlpha = .12; ctx.fillRect(0, 0, width, height); }
      // Subtle edge foliage sway and wind-blown leaves; no invented solid objects in the room.
      ctx.strokeStyle = leaf; ctx.globalAlpha = night ? .12 : .22;
      for (const side of [0, 1]) {
        ctx.beginPath(); ctx.moveTo(side * width, height * .68);
        ctx.quadraticCurveTo(side * width + (side ? -1 : 1) * 12, height * .45, side * width + Math.sin(time * .4) * 7, height * .28); ctx.stroke();
      }
      if (!night) {
        ctx.fillStyle = leaf; ctx.globalAlpha = .25;
        for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.ellipse(((time * .018 + i * .33) % 1) * width, height * (.5 + Math.sin(time * .3 + i) * .1), 3, 1, time, 0, Math.PI * 2); ctx.fill(); }
        // Occasional tiny bird/plane silhouettes, restricted to clear daytime sky.
        if (effect === 'clear' && time % 80 < 12) { const x = time % 80 / 12 * width; ctx.strokeStyle = leaf; ctx.beginPath(); ctx.moveTo(x - 4, height * .19); ctx.lineTo(x, height * .185); ctx.lineTo(x + 4, height * .19); ctx.stroke(); }
      }
      ctx.globalAlpha = 1;
    }
    function resize() {
      if (!el || !ctx) return;
      const rect = el.getBoundingClientRect(); width = rect.width; height = rect.height;
      // The masked panorama canvas spans the whole world; cap its backing store so wide screens stay light.
      const dpr = skyMask ? Math.min(1, 1600 / Math.max(width, 1)) : Math.min(window.devicePixelRatio || 1, 2);
      el.width = Math.round(width * dpr); el.height = Math.round(height * dpr); ctx.setTransform(dpr, 0, 0, dpr, 0, 0); draw();
    }
    function tick(now: number) {
      if (document.hidden || !visible || reduced.matches) { frame = 0; return; }
      if (now - last >= 33) { time += Math.min((now - last) / 1000, .25); last = now; draw(); }
      frame = requestAnimationFrame(tick);
    }
    function resume() {
      cancelAnimationFrame(frame); frame = 0;
      if (!document.hidden && visible) { draw(); if (!reduced.matches) { last = performance.now(); frame = requestAnimationFrame(tick); } }
    }
    const ro = new ResizeObserver(resize); ro.observe(el);
    const io = new IntersectionObserver(entries => { visible = entries[0]?.isIntersecting ?? false; resume(); }); io.observe(el);
    document.addEventListener('visibilitychange', resume); reduced.addEventListener('change', resume);
    if (skyMask) buildSprites();
    resize(); resume();
    return () => { cancelAnimationFrame(frame); ro.disconnect(); io.disconnect(); document.removeEventListener('visibilitychange', resume); reduced.removeEventListener('change', resume); };
  }, [phase, effect, weather, scene, skyMask]);

  if (!state) return null;
  return <div aria-hidden="true" className={`living-environment living-${scene} living-${state.phase} living-${state.effect}${usesNightGrading(state) ? ' living-preview-night' : ''}${skyMask ? ' living-masked' : ''}`} data-living-scene={scene} data-phase={state.phase} data-weather={state.effect} data-lights={state.lightsOn ? 'on' : 'off'}>
    <div className="living-grade" />
    {exteriorMask && <div ref={exterior} className="living-exterior" style={{ WebkitMaskImage: `url(${exteriorMask})`, maskImage: `url(${exteriorMask})` }} />}
    {exteriorMask && cityLights && <div className="living-city-lights" style={{ WebkitMaskImage: `url(${exteriorMask})`, maskImage: `url(${exteriorMask})` }}><canvas ref={lights} /></div>}
    <div className="living-window" style={skyMask ? { WebkitMaskImage: `url(${skyMask})`, maskImage: `url(${skyMask})` } : undefined}><canvas ref={canvas} /></div>
    {state.lightsOn && scene !== 'rotunda' && <div className="living-lights" />}
  </div>;
}