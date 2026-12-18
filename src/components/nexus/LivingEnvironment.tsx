import { useEffect, useRef, useState } from 'react';
import { useStLouisWeather } from '@/services/stLouisWeather';
import { applyWeatherPreview, forcedWeatherPreview, livingParticleLimit, usesNightGrading, livingState } from '@/lib/livingEnvironment';

type Scene = 'rotunda' | 'office' | 'stadium';
/** skyMask: alpha image aligned to the scene; when set, every sky effect (clouds, stars, rain, fog) is clipped to it. */
export function LivingEnvironment({ scene, skyMask }: { scene: Scene; skyMask?: string }) {
  const weather = useStLouisWeather();
  const [clock, setClock] = useState(() => new Date());
  const canvas = useRef<HTMLCanvasElement>(null);
  const [search] = useState(() => window.location.search);
  const forced = forcedWeatherPreview(search);
  const state = forced ?? (weather ? applyWeatherPreview(livingState(weather, clock), search) : null);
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
    function draw() {
      if (!ctx) return;
      ctx.clearRect(0, 0, width, height);
      const night = phase === 'night';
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
        ctx.globalAlpha = .25; ctx.beginPath(); ctx.arc(width * .72, height * .13, Math.min(width, height) * (skyMask ? .014 : .035), 0, Math.PI * 2); ctx.fill();
      }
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
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      el.width = Math.round(width * dpr); el.height = Math.round(height * dpr); ctx.setTransform(dpr, 0, 0, dpr, 0, 0); draw();
    }
    function tick(now: number) {
      if (document.hidden || !visible || reduced.matches) { frame = 0; return; }
      if (now - last >= 33) { time += Math.min((now - last) / 1000, .05); last = now; draw(); }
      frame = requestAnimationFrame(tick);
    }
    function resume() {
      cancelAnimationFrame(frame); frame = 0;
      if (!document.hidden && visible) { draw(); if (!reduced.matches) { last = performance.now(); frame = requestAnimationFrame(tick); } }
    }
    const ro = new ResizeObserver(resize); ro.observe(el);
    const io = new IntersectionObserver(entries => { visible = entries[0]?.isIntersecting ?? false; resume(); }); io.observe(el);
    document.addEventListener('visibilitychange', resume); reduced.addEventListener('change', resume);
    resize(); resume();
    return () => { cancelAnimationFrame(frame); ro.disconnect(); io.disconnect(); document.removeEventListener('visibilitychange', resume); reduced.removeEventListener('change', resume); };
  }, [phase, effect, weather, scene, skyMask]);

  if (!state) return null;
  return <div aria-hidden="true" className={`living-environment living-${scene} living-${state.phase} living-${state.effect}${usesNightGrading(state) ? ' living-preview-night' : ''}${skyMask ? ' living-masked' : ''}`} data-living-scene={scene} data-phase={state.phase} data-weather={state.effect} data-lights={state.lightsOn ? 'on' : 'off'}>
    <div className="living-grade" />
    <div className="living-window" style={skyMask ? { WebkitMaskImage: `url(${skyMask})`, maskImage: `url(${skyMask})` } : undefined}><canvas ref={canvas} /></div>
    {state.lightsOn && scene !== 'rotunda' && <div className="living-lights" />}
  </div>;
}