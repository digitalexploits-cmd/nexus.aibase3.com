import { useEffect, useRef, useState, type RefObject } from 'react';
import { useStLouisWeather } from '@/services/stLouisWeather';
import { stadiumLevel, useCardinalsHomeGames } from '@/services/cardinalsSchedule';
import { parseTimePreview } from '@/lib/cityLights';
import { chicagoMinutes } from '@/lib/livingEnvironment';
import { bayElementLimit, currentLateWorker, resolveBayScene, type BayKey, type BayScene } from '@/lib/bayLife';

type P = [number, number];
type Geo = {
  window: [number, number, number, number]; // x0,y0,x1,y1 of the glass, image fractions
  sky: number;          // sky bottom (y)
  roads?: { a: P; b: P; secs: number }[];   // bridges / highways (real-time crossing seconds)
  rail?: { a: P; b: P };
  river?: { a: P; b: P; secs: number };
  riverboat?: { a: P; b: P };
  paths?: { a: P; b: P }[];
  trees?: [number, number, number, number][];
  arch?: { x: number; top: number; base: number; half: number };
  stadium?: { lights: P[]; bowl: [number, number, number, number] };
  track?: { c: P; rx: number; ry: number };
  monitors?: [number, number, number, number][];
  desk: P;
};
// Geometry traced from each installed still (fractions of the 16:9 image). Update if a bay image is replaced.
const GEO: Record<BayKey, Geo> = {
  mission: { window: [.24, .3, 1, .82], sky: .5, desk: [.5, .7],
    arch: { x: .6375, top: .39, base: .575, half: .037 },
    stadium: { lights: [[.345, .45], [.365, .45], [.86, .44], [.88, .44]], bowl: [.24, .56, 1, .8] },
    paths: [{ a: [.25, .62], b: [.5, .6] }] },
  technical: { window: [.25, .25, 1, .78], sky: .5, desk: [.55, .66],
    arch: { x: .705, top: .36, base: .56, half: .05 },
    roads: [{ a: [.42, .585], b: [.62, .578], secs: 34 }],
    river: { a: [.55, .6], b: [1, .76], secs: 900 }, riverboat: { a: [.5, .59], b: [.85, .63] },
    paths: [{ a: [.85, .64], b: [1, .66] }], trees: [[.86, .6, 1, .68]],
    monitors: [[.43, .62, .56, .7], [.6, .67, .64, .71]] },
  // Geometry matches the v5 still (three bridges, river bending south, distant oval).
  capability: { window: [.27, .19, 1, .8], sky: .47, desk: [.4, .82],
    roads: [{ a: [.44, .76], b: [.99, .53], secs: 40 }],
    river: { a: [.28, .45], b: [1, .8], secs: 900 },
    track: { c: [.77, .51], rx: .15, ry: .025 }, trees: [[.3, .62, .45, .7]] },
  operations: { window: [.25, .3, 1, .8], sky: .5, desk: [.7, .8],
    roads: [{ a: [.3, .84], b: [.62, .8], secs: 36 }, { a: [.5, .72], b: [1, .62], secs: 45 }],
    river: { a: [.27, .58], b: [.42, .92], secs: 900 }, trees: [[.85, .66, 1, .72]],
    monitors: [[.3, .82, .48, .88], [.5, .84, .75, .9], [.78, .86, .98, .92]] },
};

const lerp = (a: P, b: P, t: number): P => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
const hash = (n: number) => { const x = Math.sin(n * 127.1) * 43758.5453; return x - Math.floor(x); };

export function BayLivingLayer({ bay, imgRef }: { bay: BayKey; imgRef: RefObject<HTMLImageElement> }) {
  const weather = useStLouisWeather();
  const [now, setNow] = useState(() => new Date());
  const search = typeof window !== 'undefined' ? window.location.search : '';
  const canvas = useRef<HTMLCanvasElement>(null);
  const scene = resolveBayScene(weather, now, search);
  const sceneRef = useRef<BayScene | null>(scene);
  sceneRef.current = scene;
  const games = useCardinalsHomeGames();
  const gamesRef = useRef(games);
  gamesRef.current = games;
  const gamePreview = parseTimePreview(search, 'game');
  const gamePreviewRef = useRef(gamePreview);
  gamePreviewRef.current = gamePreview;
  useEffect(() => { const t = setInterval(() => { if (!document.hidden) setNow(new Date()); }, 10000); return () => clearInterval(t); }, []);
  const active = !!scene;

  useEffect(() => {
    const el = canvas.current; const ctx = el?.getContext('2d');
    if (!el || !ctx || !active) return;
    const g = GEO[bay];
    let W = 0, H = 0, ox = 0, oy = 0, iw = 0, ih = 0, frame = 0, last = 0, visible = true;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)');
    const X = (x: number) => ox + x * iw, Y = (y: number) => oy + y * ih;
    function layout() {
      if (!el || !ctx) return;
      const r = el.getBoundingClientRect(); W = r.width; H = r.height;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      el.width = Math.round(W * dpr); el.height = Math.round(H * dpr); ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      mapBox();
    }
    // Map onto the image's rendered box (object-cover on desktop, object-contain on mobile); re-run each frame because the hero can move without resizing.
    function mapBox() {
      const img = imgRef.current; if (!el) return; const r = el.getBoundingClientRect();
      const ir = img?.getBoundingClientRect() ?? r; const fit = img ? getComputedStyle(img).objectFit : 'cover';
      const ar = img && img.naturalWidth ? img.naturalWidth / img.naturalHeight : 16 / 9;
      const s = fit === 'contain' ? Math.min(ir.width / ar, ir.height) : Math.max(ir.width / ar, ir.height);
      iw = ar * s; ih = s; ox = ir.left - r.left + (ir.width - iw) / 2; oy = ir.top - r.top + (ir.height - ih) / 2;
    }
    function draw(t: number) {
      const sc = sceneRef.current; if (!sc || !ctx) return;
      ctx.clearRect(0, 0, W, H); mapBox();
      const cap = bayElementLimit(window.innerWidth);
      const night = sc.phase === 'night', dark = night || sc.phase === 'dusk';
      const [wx0, wy0, wx1, wy1] = g.window;
      const wet = sc.effect === 'rain' || sc.effect === 'storm';
      ctx.save(); ctx.beginPath(); ctx.rect(ox, oy, iw, ih); ctx.clip();
      // 6. Time-of-day grading over the whole still.
      const grade: Record<string, [string, number]> = { dawn: ['255,170,120', .12], day: ['255,255,255', 0], golden: ['255,170,70', .14], dusk: ['120,70,140', .14], night: ['8,14,32', .26] };
      const [gc, ga] = grade[sc.phase]; if (ga) { ctx.fillStyle = `rgba(${gc},${ga})`; ctx.fillRect(ox, oy, iw, ih); }
      // Night rule: interiors mostly dark, outside lights dominate.
      const worker = currentLateWorker(Date.now(), night) === bay;
      if (night) { ctx.fillStyle = worker ? 'rgba(2,4,10,.22)' : 'rgba(2,4,10,.72)'; ctx.fillRect(ox, oy, iw, ih); ctx.clearRect(X(wx0), Y(wy0), X(wx1) - X(wx0), Y(wy1) - Y(wy0)); ctx.fillStyle = 'rgba(6,12,34,.55)'; ctx.fillRect(X(wx0), Y(wy0), X(wx1) - X(wx0), Y(wy1) - Y(wy0)); }
      // Passing clouds dim the interior.
      const cloudDim = sc.effect === 'clear' ? 0 : (.5 + .5 * Math.sin(t / 47)) * (sc.effect === 'clouds' ? .08 : .12);
      if (!night && cloudDim) { ctx.fillStyle = `rgba(10,14,24,${cloudDim})`; ctx.fillRect(ox, oy, iw, ih); }
      ctx.beginPath(); ctx.rect(X(wx0), Y(wy0), X(wx1) - X(wx0), Y(wy1) - Y(wy0)); ctx.save(); ctx.clip();
      // 14. Moon and stars.
      if (night && sc.effect === 'clear') {
        ctx.fillStyle = 'rgba(235,240,255,.7)';
        for (let i = 0; i < 30 * cap; i++) { const tw = .4 + .6 * Math.abs(Math.sin(t * .7 + i)); ctx.globalAlpha = tw * .7; ctx.fillRect(X(wx0 + hash(i) * (wx1 - wx0)), Y(wy0 + hash(i + 50) * (g.sky - wy0) * .8), 1.2, 1.2); }
        ctx.globalAlpha = 1;
        const lit = (1 - Math.cos(sc.moon * Math.PI * 2)) / 2;
        if (lit > .12) { const mx = X(wx0 + (wx1 - wx0) * .82), my = Y(wy0 + .06), mr = ih * .018;
        ctx.fillStyle = 'rgba(240,240,225,.85)'; ctx.beginPath(); ctx.arc(mx, my, mr, 0, Math.PI * 2); ctx.fill();
        // Shadow disc slides across to approximate the lunar phase (waxing lit on the right).
        const off = sc.moon < .5 ? -2 * mr * (sc.moon / .5) : 2 * mr * (1 - (sc.moon - .5) / .5);
        if (lit < .97) { ctx.fillStyle = 'rgba(14,20,40,.95)'; ctx.beginPath(); ctx.arc(mx + off, my, mr * 1.02, 0, Math.PI * 2); ctx.fill(); } }
      }
      // 8. Clouds drifting with the live wind + cloud shadows on the land.
      const drift = sc.windToward * (0.002 + sc.windMph * 0.0004);
      const nClouds = sc.effect === 'clear' ? 2 : 5;
      ctx.filter = 'blur(14px)';
      for (let i = 0; i < nClouds; i++) {
        const x = (((hash(i + 9) + t * drift / 10) % 1.4) + 1.4) % 1.4 - .2;
        if (!night) { ctx.fillStyle = 'rgba(0,10,20,.10)'; ctx.beginPath(); ctx.ellipse(X(wx0 + (x + .05) * (wx1 - wx0)), Y(g.sky + .12 + hash(i) * .1), iw * .08, ih * .02, 0, 0, Math.PI * 2); ctx.fill(); }
      }
      ctx.filter = 'none';
      // 6. Sun-glitter path on the river tracking the sun; golden-minute flare.
      if (g.river && !night && sc.effect !== 'fog') {
        const at = lerp(g.river.a, g.river.b, .2 + sc.sun * .6);
        for (let i = 0; i < 18 * cap; i++) { const a = .15 + .35 * Math.abs(Math.sin(t * 3 + i * 1.7)); ctx.fillStyle = `rgba(255,${sc.phase === 'day' ? 245 : 190},${sc.phase === 'day' ? 210 : 120},${a})`; ctx.fillRect(X(at[0] + (hash(i) - .5) * .06), Y(at[1] + (hash(i + 3) - .5) * .02), 3, 1); }
      }
      if (sc.goldenMinute) { const gr = ctx.createRadialGradient(X(.9), Y(g.sky), 0, X(.9), Y(g.sky), iw * .4); gr.addColorStop(0, 'rgba(255,190,90,.35)'); gr.addColorStop(1, 'rgba(255,190,90,0)'); ctx.fillStyle = gr; ctx.fillRect(ox, oy, iw, ih); }
      // 10. Arch floodlit, stadium lights, racetrack lights.
      if (g.arch && dark) { ctx.strokeStyle = 'rgba(255,240,210,.55)'; ctx.lineWidth = 2; ctx.shadowColor = 'rgba(255,230,190,.9)'; ctx.shadowBlur = 10; ctx.beginPath(); ctx.moveTo(X(g.arch.x - g.arch.half), Y(g.arch.base)); ctx.quadraticCurveTo(X(g.arch.x), Y(g.arch.top - (g.arch.base - g.arch.top) * .95), X(g.arch.x + g.arch.half), Y(g.arch.base)); ctx.stroke(); ctx.shadowBlur = 0; }
      // Busch Stadium: lit only inside a real home-game window (MLB feed); otherwise it stays with the quiet city.
      const live = g.stadium ? stadiumLevel(gamesRef.current, Date.now(), chicagoMinutes(new Date()), gamePreviewRef.current) : 0;
      if (el && el.dataset.stadium !== live.toFixed(2)) el.dataset.stadium = live.toFixed(2);
      if (g.stadium && live > 0) {
        const k = live * (night ? 1 : sc.phase === 'day' ? .32 : .7);
        const [a, b, c2, d] = g.stadium.bowl; const cx = X((a + c2) / 2), cy = Y((b + d) / 2), rw = (c2 - a) * iw * .62;
        ctx.save(); ctx.translate(cx, cy); ctx.scale(1, Math.max(.2, (d - b) * ih / ((c2 - a) * iw)));
        const bowl = ctx.createRadialGradient(0, 0, 0, 0, 0, rw); bowl.addColorStop(0, `rgba(255,214,150,${.5 * k})`); bowl.addColorStop(1, 'rgba(255,214,150,0)');
        ctx.fillStyle = bowl; ctx.fillRect(-rw, -rw, rw * 2, rw * 2); ctx.restore();
        for (const l of g.stadium.lights) { const gr = ctx.createRadialGradient(X(l[0]), Y(l[1]), 0, X(l[0]), Y(l[1]), iw * .05); gr.addColorStop(0, `rgba(255,255,240,${.85 * k})`); gr.addColorStop(1, 'rgba(255,255,240,0)'); ctx.fillStyle = gr; ctx.fillRect(X(l[0]) - iw * .05, Y(l[1]) - iw * .05, iw * .1, iw * .1); }
        for (let i = 0; i < 120 * cap; i++) { ctx.fillStyle = `rgba(${200 + hash(i) * 55},${60 + hash(i + 1) * 120},${60 + hash(i + 2) * 120},${k * (.25 + .2 * Math.sin(t * 2 + i))})`; ctx.fillRect(X(a + hash(i + 7) * (c2 - a)), Y(b + hash(i + 8) * (d - b)), 1.5, 1.5); }
      }
      if (g.track) { const { c, rx, ry } = g.track;
        if (dark) { ctx.strokeStyle = 'rgba(255,245,210,.4)'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.ellipse(X(c[0]), Y(c[1]), rx * iw, ry * ih, 0, 0, Math.PI * 2); ctx.stroke(); }
        if (sc.raceDay) for (let i = 0; i < 8; i++) { const a = t * .25 + i * .5; ctx.fillStyle = `hsl(${i * 45},90%,60%)`; ctx.fillRect(X(c[0]) + Math.cos(a) * rx * iw, Y(c[1]) + Math.sin(a) * ry * ih, 2, 1.5); } }
      // 1. Traffic both directions, real-time; lights after dark.
      for (const [ri, r] of (g.roads ?? []).entries()) {
        const n = Math.round(8 * cap);
        for (let i = 0; i < n; i++) { const dir = i % 2 ? 1 : -1; let u = ((t / r.secs + hash(i + ri * 31)) % 1); if (dir < 0) u = 1 - u;
          const p = lerp(r.a, r.b, u); const off = dir * .004;
          ctx.fillStyle = dark ? (dir > 0 ? 'rgba(255,250,220,.95)' : 'rgba(255,40,30,.9)') : `rgba(${60 + hash(i) * 180},${60 + hash(i + 2) * 120},${70 + hash(i + 4) * 120},.85)`;
          ctx.fillRect(X(p[0]), Y(p[1] + off), dark ? 2 : 3, dark ? 1.5 : 2); }
      }
      // 1. Occasional freight train on the railroad bridge (when present in the still).
      if (g.rail) { const cyc = t % 600; if (cyc < 90) { for (let k = 0; k < 20; k++) { const p = lerp(g.rail.a, g.rail.b, cyc / 90 - k * .012); ctx.fillStyle = 'rgba(60,40,30,.9)'; ctx.fillRect(X(p[0]), Y(p[1]), 4, 2); } } }
      // 2. Barges/tows downriver (occasional upbound) with wakes; riverboat on the downtown reach.
      if (g.river) { for (let i = 0; i < 2; i++) { const up = i === 1; let u = (t / g.river.secs + i * .5) % 1; if (up) u = 1 - u; const p = lerp(g.river.a, g.river.b, u);
          ctx.fillStyle = 'rgba(120,90,60,.9)'; ctx.fillRect(X(p[0]), Y(p[1]), iw * .012, ih * .004);
          ctx.strokeStyle = 'rgba(255,255,255,.35)'; ctx.lineWidth = 1; const w = lerp(g.river.a, g.river.b, up ? u + .03 : u - .03); ctx.beginPath(); ctx.moveTo(X(p[0]), Y(p[1] + .002)); ctx.lineTo(X(w[0]), Y(w[1] - .004)); ctx.moveTo(X(p[0]), Y(p[1] + .004)); ctx.lineTo(X(w[0]), Y(w[1] + .008)); ctx.stroke();
          if (dark) { ctx.fillStyle = 'rgba(255,230,150,.9)'; ctx.fillRect(X(p[0]), Y(p[1]) - 1, 1.5, 1.5); } } }
      if (g.riverboat) { const cyc = t % 1800; if (cyc < 600) { const p = lerp(g.riverboat.a, g.riverboat.b, cyc / 600); ctx.fillStyle = 'rgba(245,245,240,.9)'; ctx.fillRect(X(p[0]), Y(p[1]) - 2, iw * .01, 3); ctx.fillStyle = 'rgba(200,40,30,.9)'; ctx.fillRect(X(p[0]) + iw * .008, Y(p[1]) - 3, 2, 4); } }
      // 4. Tiny walkers on park paths at walking pace.
      if (!night) for (const pa of g.paths ?? []) for (let i = 0; i < Math.round(3 * cap); i++) { const u = (t / 240 + hash(i + 70)) % 1; const p = lerp(pa.a, pa.b, i % 2 ? u : 1 - u); ctx.fillStyle = 'rgba(30,30,40,.8)'; ctx.fillRect(X(p[0]), Y(p[1]) - 2 + (Math.sin(t * 6 + i) > 0 ? 0 : .4), 1, 2.4); }
      // 5/12. Trees: seasonal colour + gentle sway in the wind direction.
      for (const tr of g.trees ?? []) { const [a, b, c2, d] = tr; const col = { spring: 'rgba(140,200,90,.10)', summer: 'rgba(60,130,50,.08)', fall: 'rgba(220,120,40,.18)', winter: sc.effect === 'snow' ? 'rgba(250,250,255,.25)' : 'rgba(110,90,70,.14)' }[sc.season];
        ctx.fillStyle = col; for (let i = 0; i < 10; i++) { const sw = Math.sin(t * (.6 + sc.windMph * .03) + i) * sc.windToward * (1 + sc.windMph * .1); ctx.beginPath(); ctx.ellipse(X(a + hash(i + 20) * (c2 - a)) + sw, Y(b + hash(i + 21) * (d - b)), iw * .012, ih * .01, 0, 0, Math.PI * 2); ctx.fill(); } }
      // 3/13. Birds (V flocks at dawn/dusk), winter bald eagle over the river.
      if (!night && sc.effect !== 'storm') { const vee = sc.phase === 'dawn' || sc.phase === 'dusk' || sc.phase === 'golden'; const cyc = t % 140; if (cyc < 30) { const n = vee ? 7 : 2; const bx = wx0 + (cyc / 30) * (wx1 - wx0), by = wy0 + .08;
          ctx.strokeStyle = 'rgba(25,25,35,.8)'; ctx.lineWidth = 1; for (let i = 0; i < n; i++) { const off = vee ? Math.ceil(i / 2) * (i % 2 ? 1 : -1) : i; const x = X(bx - Math.abs(off) * .008), y = Y(by + off * .006); const f = Math.sin(t * 10 + i) * 1.5; ctx.beginPath(); ctx.moveTo(x - 3, y - f); ctx.lineTo(x, y); ctx.lineTo(x + 3, y - f); ctx.stroke(); } }
        if (sc.season === 'winter' && g.river && t % 300 < 60) { const u = (t % 300) / 60; const p = lerp(g.river.a, g.river.b, u); const x = X(p[0]), y = Y(p[1] - .08 + Math.sin(u * 6) * .01); ctx.strokeStyle = 'rgba(40,30,20,.9)'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(x - 6, y - 1); ctx.lineTo(x, y); ctx.lineTo(x + 6, y - 1); ctx.stroke(); ctx.fillStyle = '#fff'; ctx.fillRect(x - .8, y - 1.5, 1.6, 1.6); } }
      // 9. Occasional airplane at real-time speed (~70 s across).
      { const cyc = t % 420; if (cyc < 70) { const x = X(wx1 - (cyc / 70) * (wx1 - wx0)), y = Y(wy0 + .05 + cyc / 70 * .03); ctx.fillStyle = dark ? 'rgba(255,60,60,.9)' : 'rgba(220,225,235,.9)'; ctx.fillRect(x, y, 3, 1); if (dark && Math.sin(t * 6) > .6) { ctx.fillStyle = '#fff'; ctx.fillRect(x + 1, y - 1, 1.5, 1.5); } } }
      // 16. Fireworks over the Arch on July 4th.
      if (sc.july4 && dark && g.arch) for (let b = 0; b < 3; b++) { const cyc = (t + b * 2.3) % 6; if (cyc < 2.5) { const cx = X(g.arch.x + (hash(b + Math.floor(t / 6)) - .5) * .2), cy = Y(g.arch.top - .06); const r = cyc / 2.5 * iw * .03; ctx.fillStyle = `hsla(${b * 120 + 20},90%,65%,${1 - cyc / 2.5})`; for (let k = 0; k < 16; k++) { const a = k / 16 * Math.PI * 2; ctx.fillRect(cx + Math.cos(a) * r, cy + Math.sin(a) * r + cyc * 2, 2, 2); } } }
      // 18. Weather on the glass: rain streaks, snow, fog.
      if (wet) { ctx.strokeStyle = 'rgba(220,230,245,.35)'; ctx.lineWidth = 1; for (let i = 0; i < 60 * cap; i++) { const x = X(wx0 + hash(i) * (wx1 - wx0)); const y = Y(wy0 + ((hash(i + 5) + t * (.08 + hash(i) * .05)) % 1) * (wy1 - wy0)); ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + .5, y + 6 + hash(i) * 8); ctx.stroke(); } }
      if (sc.effect === 'snow') { ctx.fillStyle = 'rgba(255,255,255,.8)'; for (let i = 0; i < 70 * cap; i++) { const x = X(wx0 + ((hash(i) + Math.sin(t * .5 + i) * .01 + t * .003 * sc.windToward) % 1 + 1) % 1 * (wx1 - wx0)); const y = Y(wy0 + ((hash(i + 3) + t * .02) % 1) * (wy1 - wy0)); ctx.beginPath(); ctx.arc(x, y, 1.3, 0, Math.PI * 2); ctx.fill(); } }
      if (sc.effect === 'fog') { ctx.fillStyle = `rgba(210,215,225,${.28 + .05 * Math.sin(t / 20)})`; ctx.fillRect(X(wx0), Y(wy0), X(wx1) - X(wx0), Y(wy1) - Y(wy0)); }
      if (sc.effect === 'storm' && t % 29 < .12) { ctx.fillStyle = 'rgba(230,235,255,.25)'; ctx.fillRect(X(wx0), Y(wy0), X(wx1) - X(wx0), Y(wy1) - Y(wy0)); }
      // 15. Faint interior ghost reflections in the glass at night.
      if (night) { ctx.fillStyle = 'rgba(180,200,230,.035)'; for (let i = 0; i < 4; i++) ctx.fillRect(X(wx0 + (i * .23 + .05) * (wx1 - wx0)), Y(wy0 + .2), iw * .03, ih * .25); }
      ctx.restore();
      // 7. Interior light: mullion shadows sweep with the sun; warm raking light at dusk.
      if (!night && sc.effect !== 'fog') { const shift = (sc.sun - .5) * .3; ctx.fillStyle = `rgba(0,0,0,${.07 - cloudDim * .5})`; for (let i = 0; i < 6; i++) { const x0 = X(.1 + i * .16 + shift); ctx.beginPath(); ctx.moveTo(x0, Y(.84)); ctx.lineTo(x0 + iw * .015, Y(.84)); ctx.lineTo(x0 + iw * (.06 + shift * .4), Y(1)); ctx.lineTo(x0 + iw * (.035 + shift * .4), Y(1)); ctx.fill(); } }
      if (sc.phase === 'golden' || sc.phase === 'dusk') { const gr = ctx.createLinearGradient(X(1), Y(.5), X(0), Y(.9)); gr.addColorStop(0, 'rgba(255,150,60,.16)'); gr.addColorStop(1, 'rgba(255,150,60,0)'); ctx.fillStyle = gr; ctx.fillRect(ox, Y(.5), iw, ih * .5); }
      // 7. Monitor shimmer/glow (Bays 02, 04) — dim at night unless someone is working late.
      for (const m of g.monitors ?? []) { const on = !night || worker; if (!on) continue; ctx.fillStyle = `rgba(90,180,255,${.06 + .04 * Math.sin(t * 2.3 + m[0] * 20)})`; ctx.fillRect(X(m[0]), Y(m[1]), X(m[2]) - X(m[0]), Y(m[3]) - Y(m[1])); }
      // Night rule exception: late worker — interior lights, monitor glow, figure at a desk.
      if (worker) { const [dx, dy] = g.desk; const gr = ctx.createRadialGradient(X(dx), Y(dy), 0, X(dx), Y(dy), iw * .25); gr.addColorStop(0, 'rgba(255,220,160,.28)'); gr.addColorStop(1, 'rgba(255,220,160,0)'); ctx.fillStyle = gr; ctx.fillRect(ox, oy, iw, ih); ctx.fillStyle = 'rgba(10,10,16,.85)'; ctx.beginPath(); ctx.arc(X(dx), Y(dy - .06), ih * .012, 0, Math.PI * 2); ctx.fill(); ctx.fillRect(X(dx) - ih * .014, Y(dy - .048), ih * .028, ih * .05); }
      // 4. Occasional silhouette crossing inside the bay.
      if (!night && t % 360 < 14) { const u = (t % 360) / 14; ctx.fillStyle = 'rgba(8,8,12,.55)'; const x = X(.05 + u * .9), y = Y(.66); ctx.beginPath(); ctx.arc(x, y - ih * .1, ih * .018, 0, Math.PI * 2); ctx.fill(); ctx.fillRect(x - ih * .02, y - ih * .08, ih * .04, ih * .16); }
      // 17. Bay 01 desk clock (real St. Louis time) + morning coffee steam.
      if (bay === 'mission') { ctx.font = `${Math.max(8, ih * .016)}px ui-monospace, monospace`; ctx.fillStyle = dark && !worker ? 'rgba(120,200,255,.55)' : 'rgba(120,200,255,.9)'; ctx.fillText(sc.clock, X(.585), Y(.775));
        if (sc.morning) { ctx.strokeStyle = 'rgba(255,255,255,.22)'; ctx.lineWidth = 1.2; ctx.beginPath(); for (let k = 0; k < 12; k++) { const y = Y(.76) - k * ih * .004; const x = X(.44) + Math.sin(t * 1.5 + k * .6) * 2; if (k) ctx.lineTo(x, y); else ctx.moveTo(x, y); } ctx.stroke(); } }
      ctx.restore();
    }
    const tick = (ms: number) => { if (document.hidden || !visible || reduced.matches) { frame = 0; return; } if (ms - last >= 33) { last = ms; draw(ms / 1000); } frame = requestAnimationFrame(tick); };
    const resume = () => { cancelAnimationFrame(frame); frame = 0; if (document.hidden || !visible || reduced.matches) { el.dataset.paused = 'true'; return; } el.dataset.paused = 'false'; last = 0; frame = requestAnimationFrame(tick); };
    const ro = new ResizeObserver(() => { layout(); draw(performance.now() / 1000); }); ro.observe(el); if (imgRef.current) ro.observe(imgRef.current);
    const io = new IntersectionObserver(e => { visible = e[0]?.isIntersecting ?? false; resume(); }); io.observe(el);
    document.addEventListener('visibilitychange', resume); reduced.addEventListener('change', resume);
    layout(); resume();
    return () => { cancelAnimationFrame(frame); ro.disconnect(); io.disconnect(); document.removeEventListener('visibilitychange', resume); reduced.removeEventListener('change', resume); };
  }, [active, bay, imgRef]);

  // prefers-reduced-motion: the still is served untouched (layer hidden via CSS too).
  if (!scene) return null;
  return <canvas ref={canvas} aria-hidden="true" data-testid="bay-living-layer" data-bay={bay} data-phase={scene.phase} data-weather={scene.effect}
    className="bay-living-layer pointer-events-none absolute inset-0 h-full w-full" />;
}
