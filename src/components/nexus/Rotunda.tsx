import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import { BRAND, type BayId } from "@/data/content";
import { prefersReducedMotion } from "@/lib/audio";
import rotundaHeroAsset from "@/assets/rotunda-hero-clean.png.asset.json";
import rotundaSkyMask from "@/assets/rotunda-sky-mask-v2.png.asset.json";
import rotundaExteriorMask from "@/assets/rotunda-exterior-mask.png.asset.json";
import { ROTUNDA_CITY_LIGHTS } from "@/data/rotundaCityLights";
import { StadiumScoreboard } from "./StadiumScoreboard";
import { MediaConsole } from "@/components/nexus/MediaConsole";
import { LivingEnvironment } from "@/components/nexus/LivingEnvironment";
import sineWaivLogo from "@/assets/sine-waiv-logo.png.asset.json";
import { Button } from "@/components/ui/button";
import { ChevronLeft, ChevronRight, ListChecks } from "lucide-react";
import { PAN_STEP, panoramaSize } from "@/lib/panorama";

const ROTUNDA_HERO = rotundaHeroAsset.url;
// Alpha mask of the exterior sky only (skylight + window sky), aligned 1:1 with the panorama image.
const ROTUNDA_SKY_MASK = rotundaSkyMask.url;
const HERO_NATURAL_WIDTH = 1376;

// Real-text signage placed over the (text-free) sign boards and kiosk in the panorama.
// x / y are percentages of the panorama image; size is in source-image pixels.
const SIGNS: { id: BayId; n: string; title: string; sub?: string; x: number; y: number; rot: number; size: number }[] = [
  { id: "mission",    n: "01", title: "MISSION BRIEF",     sub: "FOUNDER OFFICE",    x: 13.6, y: 30.6, rot: 11,  size: 13 },
  { id: "technical",  n: "02", title: "TECHNICAL BRIEF",   sub: "CONFERENCE ROOM",   x: 32.2, y: 36.6, rot: 7,   size: 8.6 },
  { id: "capability", n: "03", title: "CAPABILITY BRIEF",                            x: 68.4, y: 36.5, rot: -5,  size: 8.6 },
  { id: "operations", n: "04", title: "OPERATIONS CENTER", sub: "COMMAND & CONTROL", x: 87.0, y: 31.6, rot: -10, size: 11.5 },
];
const KIOSK: { id: BayId; n: string; lines: [string, string]; x: number }[] = [
  { id: "mission",    n: "01", lines: ["MISSION", "BRIEF"],     x: 37.5 },
  { id: "technical",  n: "02", lines: ["TECHNICAL", "BRIEF"],   x: 45.9 },
  { id: "capability", n: "03", lines: ["CAPABILITY", "BRIEF"],  x: 54.2 },
  { id: "operations", n: "04", lines: ["OPERATIONS", "CENTER"], x: 62.5 },
];

interface Props {
  onSelect: (id: BayId) => void;
  onOpenVault: () => void;
  onOpenClaimsLedger: () => void;
}

type ZoneId = BayId | "vault";
type Zone = {
  id: ZoneId;
  label: string;
  sub: string;
  index: string;
  /** Horizontal position along the panorama, 0 = far left, 1 = far right. */
  pos: number;
  synthetic?: boolean;
};

const ZONES: Zone[] = [
  { id: "mission",    label: "Mission Brief",     sub: "Founder Office",       index: "01", pos: 0.08 },
  { id: "technical",  label: "Technical Brief",   sub: "Conference Room",      index: "02", pos: 0.30 },
  { id: "capability", label: "Capability Brief",  sub: "",                     index: "03", pos: 0.58 },
  { id: "operations", label: "Operations Center", sub: "Command & Control",    index: "04", pos: 0.82 },
  { id: "vault",      label: "Evidence Vault",    sub: "Secured Archive",      index: "05", pos: 0.97, synthetic: true },
];

const LOCK_THRESHOLD = 0.035;
const STEP_H = PAN_STEP;
const STEP_V = 0.15;

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));


export const Rotunda = ({ onSelect, onOpenVault, onOpenClaimsLedger }: Props) => {
  const reduced = prefersReducedMotion();

  // ---------- Reduced-motion fallback ----------
  if (reduced) {
    return (
      <section className="relative h-[100dvh] w-full overflow-hidden bg-[#05070a]">
        <img loading="eager" fetchPriority="high" decoding="async" src={ROTUNDA_HERO} alt="Nexus rotunda overlooking the Gateway Arch in St. Louis" className="absolute inset-0 w-full h-full object-cover opacity-70" draggable={false} />
        <div className="absolute inset-0 bg-background/60" />
        <LivingEnvironment scene="rotunda" />
        <div className="relative z-10 h-full flex flex-col items-center justify-center gap-4 container">
          <h1 className="mono text-primary text-lg tracking-[0.32em]">NEXUS ROTUNDA</h1>
          <p className="mono text-xs text-muted-foreground tracking-widest">SELECT A ZONE</p>
          <div className="grid gap-3 w-full max-w-md mt-4">
            {ZONES.map((z) => (
              <button
                key={z.id}
                onClick={() => (z.id === "vault" ? onOpenVault() : onSelect(z.id as BayId))}
                className="panel px-4 py-3 flex items-center justify-between hover:border-primary/60 transition-colors"
              >
                <div className="text-left">
                  <div className="mono text-[0.6rem] tracking-widest text-primary">{z.index} · {z.label.toUpperCase()}</div>
                  <div className="text-xs text-muted-foreground">{z.sub}</div>
                </div>
                <span className="mono text-xs text-primary">ENTER →</span>
              </button>
            ))}
          </div>
          <Button variant="outline" onClick={onOpenClaimsLedger}><ListChecks className="w-4 h-4 mr-2" />CLAIMS LEDGER</Button>
        </div>
      </section>
    );
  }

  return <RotundaPanorama onSelect={onSelect} onOpenVault={onOpenVault} onOpenClaimsLedger={onOpenClaimsLedger} />;
};

const RotundaPanorama = ({ onSelect, onOpenVault, onOpenClaimsLedger }: Props) => {

  // ---------- First-person camera ----------
  // Initial framing differs on mobile: center on the Arch so the centerpiece,
  // right-leg river, and Busch Stadium all read on a narrow viewport.
  const isMobileInitial = typeof window !== "undefined" && window.matchMedia("(max-width: 767px)").matches;
  const [heading, setHeading] = useState(isMobileInitial ? 0.50 : 0.30);
  // Upward camera framing crops floor only; the original image and world proportions stay intact.
  const [headingV, setHeadingV] = useState(0.22);
  const [dragging, setDragging] = useState(false);
  const [snapping, setSnapping] = useState(false);
  const [hintVisible, setHintVisible] = useState(() => {
    if (typeof window === "undefined") return true;
    try { return window.localStorage.getItem("nexus.rotunda.hintSeen") !== "1"; }
    catch { return true; }
  });
  const [mediaConsoleOpen, setMediaConsoleOpen] = useState(false);

  const interactedRef = useRef(false);
  const headingRef = useRef(heading);
  const headingVRef = useRef(headingV);
  headingRef.current = heading;
  headingVRef.current = headingV;

  // Idle micro-drift — very slow living motion when the visitor is not interacting.
  // Creates the feeling of a real space rather than a frozen panorama.
  const [idleOffset, setIdleOffset] = useState({ x: 0, y: 0 });
  useEffect(() => {
    if (dragging || snapping) return;
    let raf = 0;
    const start = performance.now();
    let last = -Infinity;
    const tick = (now: number) => {
      raf = requestAnimationFrame(tick);
      // Re-render ~10x/s; the 140ms CSS transition interpolates between steps, so motion stays smooth
      // while the main thread stays free for input (INP).
      if (now - last < 100) return;
      last = now;
      const t = (now - start) / 1000;
      // Extremely gentle elliptical drift (~0.4% of travel)
      setIdleOffset({
        x: Math.sin(t * 0.11) * 0.0035,
        y: Math.cos(t * 0.085) * 0.0022,
      });
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [dragging, snapping]);

  const lockedZone = useMemo(() => {
    let best: { z: Zone; d: number } | null = null;
    for (const z of ZONES) {
      const d = Math.abs(z.pos - heading);
      if (d < LOCK_THRESHOLD && (!best || d < best.d)) best = { z, d };
    }
    return best?.z ?? null;
  }, [heading]);

  const prevLockRef = useRef<ZoneId | null>(null);
  useEffect(() => {
    prevLockRef.current = lockedZone?.id ?? null;
  }, [lockedZone]);

  const dismissHint = useCallback(() => {
    if (!interactedRef.current) {
      interactedRef.current = true;
      setHintVisible(false);
      try { window.localStorage.setItem("nexus.rotunda.hintSeen", "1"); } catch { /* Storage may be unavailable; keep the hint dismissed for this visit. */ }
    }
  }, []);

  const enterZone = useCallback((z: Zone) => {
    if (z.id === "vault") onOpenVault();
    else onSelect(z.id as BayId);
  }, [onOpenVault, onSelect]);


  const stepH = useCallback((delta: number) => {
    dismissHint();
    setSnapping(true);
    setHeading((h) => clamp(h + delta));
    window.setTimeout(() => setSnapping(false), 350);
  }, [dismissHint]);

  const stepV = useCallback((delta: number) => {
    dismissHint();
    setSnapping(true);
    setHeadingV((v) => clamp(v + delta));
    window.setTimeout(() => setSnapping(false), 350);
  }, [dismissHint]);

  // Measured travel (both axes)
  const sectionRef = useRef<HTMLElement | null>(null);
  const worldRef = useRef<HTMLDivElement | null>(null);
  const imageRef = useRef<HTMLImageElement | null>(null);
  const [viewW, setViewW] = useState(0);
  const [viewH, setViewH] = useState(0);
  const [worldW, setWorldW] = useState(0);
  const [worldH, setWorldH] = useState(0);
  const travelX = Math.max(0, worldW - viewW);
  const travelY = Math.max(0, worldH - viewH);

  const measure = useCallback(() => {
    const section = sectionRef.current;
    const image = imageRef.current;
    if (!section || !image || !image.naturalWidth || !image.naturalHeight) return;
    const width = section.clientWidth;
    const height = section.clientHeight;
    const size = panoramaSize(width, height, image.naturalWidth / image.naturalHeight);
    setViewW(width);
    setViewH(height);
    setWorldW(size.width);
    setWorldH(size.height);
  }, []);

  useEffect(() => {
    measure();
    const ro = new ResizeObserver(measure);
    if (sectionRef.current) ro.observe(sectionRef.current);
    window.addEventListener("resize", measure);
    return () => { ro.disconnect(); window.removeEventListener("resize", measure); };
  }, [measure]);

  // Drag: horizontal + vertical
  const dragStartRef = useRef<{ x: number; y: number; heading: number; headingV: number } | null>(null);
  const onPointerDown = useCallback((e: React.PointerEvent) => {
    if (e.button !== 0 && e.pointerType === "mouse") return;
    if ((e.target as Element).closest("button, a, input, [role='dialog']")) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    dragStartRef.current = {
      x: e.clientX, y: e.clientY,
      heading: headingRef.current, headingV: headingVRef.current,
    };
    setDragging(true);
    setSnapping(false);
    dismissHint();
  }, [dismissHint]);
  // Coalesce pointer moves to one state update per animation frame (INP).
  const moveRafRef = useRef(0);
  const lastPointRef = useRef<{ x: number; y: number } | null>(null);
  const onPointerMove = useCallback((e: React.PointerEvent) => {
    if (!dragStartRef.current) return;
    lastPointRef.current = { x: e.clientX, y: e.clientY };
    if (moveRafRef.current) return;
    moveRafRef.current = requestAnimationFrame(() => {
      moveRafRef.current = 0;
      const start = dragStartRef.current;
      const point = lastPointRef.current;
      if (!start || !point) return;
      if (travelX > 0) setHeading(clamp(start.heading + -((point.x - start.x) / travelX)));
      if (travelY > 0) setHeadingV(clamp(start.headingV + -((point.y - start.y) / travelY)));
    });
  }, [travelX, travelY]);
  useEffect(() => () => cancelAnimationFrame(moveRafRef.current), []);
  const endDrag = useCallback(() => {
    cancelAnimationFrame(moveRafRef.current);
    moveRafRef.current = 0;
    dragStartRef.current = null;
    setDragging(false);
  }, []);

  // Keyboard
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (document.querySelector('[role="dialog"]') || (e.target as Element).closest("input, textarea, button, select, a")) return;
      if (e.key === "ArrowLeft") { e.preventDefault(); stepH(-STEP_H); }
      else if (e.key === "ArrowRight") { e.preventDefault(); stepH(STEP_H); }
      else if (e.key === "ArrowUp") { e.preventDefault(); stepV(-STEP_V); }
      else if (e.key === "ArrowDown") { e.preventDefault(); stepV(STEP_V); }
      else if ((e.key === "Enter" || e.key === " ") && lockedZone) { e.preventDefault(); enterZone(lockedZone); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [lockedZone, enterZone, stepH, stepV]);

  useEffect(() => {
    const t = window.setTimeout(() => setHintVisible(false), 4000);
    return () => window.clearTimeout(t);
  }, []);

  // Apply idle drift only when not actively controlled
  const effectiveHeading = dragging || snapping ? heading : clamp(heading + idleOffset.x);
  const effectiveHeadingV = dragging || snapping ? headingV : clamp(headingV + idleOffset.y);

  const translateX = travelX > 0 ? -effectiveHeading * travelX : (viewW - worldW) / 2;
  const translateY = travelY > 0 ? -effectiveHeadingV * travelY : (viewH - worldH) / 2;
  const worldTransform = `translate3d(${translateX}px, ${translateY}px, 0)`;
  const worldTransition = snapping
    ? "transform 600ms cubic-bezier(0.22,1,0.36,1)"
    : dragging
      ? "none"
      : "transform 140ms linear";

  return (
    <section
      ref={sectionRef}
      className="relative w-full h-[100dvh] overflow-hidden bg-background select-none"
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={endDrag}
      onPointerCancel={endDrag}
      style={{ cursor: dragging ? "grabbing" : "grab", touchAction: "none" }}
    >
      {/* WORLD — panorama scaled so height fills the viewport, width preserves aspect.
          Mobile uses 100dvh (Arch-centered initial framing keeps stadium/river readable);
          tablet/desktop uses 135dvh for a fuller first-person feel. */}
      <div
        ref={worldRef}
        className="absolute top-0 left-0"
        style={{
          width: worldW || "100%",
          height: worldH || "100%",
          transform: worldTransform,
          transition: worldTransition,
          willChange: "transform",
          "--u": `${(worldW || 1376) / HERO_NATURAL_WIDTH}px`,
        } as React.CSSProperties}
      >
        <img
          ref={imageRef}
          src={ROTUNDA_HERO}
          loading="eager"
          fetchPriority="high"
          decoding="async"
          alt="Panoramic view of the Nexus rotunda overlooking the Gateway Arch in St. Louis"
          className="block max-w-none w-full h-full object-cover"
          style={{ filter: "brightness(1.08) contrast(1.06) saturate(1.10)" }}
          draggable={false}
          onLoad={measure}
        />

        {/* Sky life (drifting clouds, stars, weather) is clipped to the sky; the night grade and the clock-driven city lights cover the whole exterior behind the glass. */}
        <LivingEnvironment scene="rotunda" skyMask={ROTUNDA_SKY_MASK} exteriorMask={rotundaExteriorMask.url} cityLights={ROTUNDA_CITY_LIGHTS} still={ROTUNDA_HERO} />

        {/* Rotunda floor — feathered concrete band grounding the etched crest. */}
        <div
          aria-hidden
          className="absolute inset-x-0 bottom-0 pointer-events-none"
          style={{
            height: "22%",
            background:
              "linear-gradient(to top, rgba(26,31,40,0.92) 0%, rgba(30,36,46,0.55) 55%, transparent 100%)",
          }}
        />

        {/* Operational floor indicator lights — subtle status dots that feel alive */}
        <div aria-hidden className="absolute inset-x-0 bottom-[3%] pointer-events-none flex justify-center gap-[min(8%,48px)]">
          {[0, 1, 2, 3, 4].map((i) => (
            <div
              key={i}
              className="w-1 h-1 rounded-full bg-primary/50 rotunda-status-dot"
              style={{ animationDelay: `${i * 0.7}s` }}
            />
          ))}
        </div>

        {/* Etched-in-concrete floor emblem — SINE~WaiV crest embossed into the
            rotunda floor. Perspective-tilted, low-opacity, blended so it reads
            as milled/engraved stone rather than a pasted graphic. */}
        <div
          aria-hidden
          className="absolute left-1/2 pointer-events-none"
          style={{
            bottom: "0.5%",
            width: "min(28%, 380px)",
            aspectRatio: "1550 / 640",
            transform: "translateX(-50%) perspective(900px) rotateX(72deg)",
            transformOrigin: "50% 100%",
          }}
        >
          {/* Engraved fill — desaturated, low opacity, soft-light blend */}
          <img
            src={sineWaivLogo.url}
            alt=""
            draggable={false}
            className="absolute inset-0 w-full h-full object-contain"
            style={{
              opacity: 0.22,
              mixBlendMode: "soft-light",
              filter: "grayscale(1) contrast(1.15) brightness(0.9)",
            }}
          />
          {/* Highlight pass — thin warm rim to fake chiseled edges */}
          <img
            src={sineWaivLogo.url}
            alt=""
            draggable={false}
            className="absolute inset-0 w-full h-full object-contain"
            style={{
              opacity: 0.18,
              mixBlendMode: "overlay",
              filter: "grayscale(1) brightness(1.4) contrast(1.3)",
              transform: "translateY(-1px)",
            }}
          />
          {/* Shadow pass — deep inset shadow below to fake depth */}
          <img
            src={sineWaivLogo.url}
            alt=""
            draggable={false}
            className="absolute inset-0 w-full h-full object-contain"
            style={{
              opacity: 0.35,
              mixBlendMode: "multiply",
              filter: "grayscale(1) brightness(0.35) blur(0.6px)",
              transform: "translateY(1.5px)",
            }}
          />
        </div>

        {/* Busch Stadium scoreboard — real game text from the MLB feed, standing on the stadium section seen from the Bay 02 window (always within pan range); dark unless a home game is on. */}
        <StadiumScoreboard x={28.8} y={54.3} />

        {/* Bay signage — real text on the sign boards (the panorama image itself carries no lettering). */}
        {SIGNS.map((sg) => (
          <button
            key={`sign-${sg.id}`}
            type="button"
            tabIndex={-1}
            aria-hidden
            data-testid={`rotunda-sign-${sg.n}`}
            onPointerDown={(e) => e.stopPropagation()}
            onClick={(e) => { e.stopPropagation(); dismissHint(); onSelect(sg.id); }}
            className="rotunda-sign"
            style={{ left: `${sg.x}%`, top: `${sg.y}%`, transform: `translate(-50%, -50%) rotate(${sg.rot}deg)`, fontSize: `calc(var(--u) * ${sg.size})` }}
          >
            <span className="rotunda-sign-bay">BAY {sg.n}</span>
            <span className="rotunda-sign-title">{sg.title}</span>
            {sg.sub && <span className="rotunda-sign-sub">{sg.sub}</span>}
          </button>
        ))}

        {/* Kiosk table — real text for the objective tiles. */}
        <div aria-hidden className="rotunda-kiosk-head" style={{ left: "50.1%", top: "73.3%", fontSize: "calc(var(--u) * 6.5)" }}>SELECT OBJECTIVE</div>
        {KIOSK.map((k) => (
          <button
            key={`kiosk-${k.id}`}
            type="button"
            tabIndex={-1}
            aria-hidden
            data-testid={`rotunda-kiosk-${k.n}`}
            onPointerDown={(e) => e.stopPropagation()}
            onClick={(e) => { e.stopPropagation(); dismissHint(); onSelect(k.id); }}
            className="rotunda-kiosk-tile"
            style={{ left: `${k.x}%`, top: "79%", fontSize: "calc(var(--u) * 7.5)" }}
          >
            <span className="rotunda-kiosk-n">{k.n}</span>
            <span>{k.lines[0]}</span>
            <span>{k.lines[1]}</span>
          </button>
        ))}

        {/* Zone markers — kiosk labels with strict 3-tier hierarchy:
            (1) index chip · (2) title · (3) sub. Label block is width-capped
            so adjacent zones never overlap on any breakpoint. */}
        {ZONES.map((z) => {
          const isLocked = lockedZone?.id === z.id;
          return (
            <button
              key={z.id}
              onPointerDown={(e) => e.stopPropagation()}
              onClick={(e) => { e.stopPropagation(); dismissHint(); enterZone(z); }}
              className="bay-hover-glow absolute top-[46%] group rounded-sm px-3 py-4 -m-3 touch-manipulation focus:outline-none focus-visible:ring-2 focus-visible:ring-primary/70 hidden md:block"
              style={{ left: `${z.pos * 100}%`, transform: "translate(-50%, -50%)", minWidth: 56, minHeight: 88 }}
              aria-label={`${z.id === "vault" ? "Open" : "Enter"} ${z.label}`}
            >
              <div className="relative flex flex-col items-center pointer-events-auto">
                {/* Beacon */}
                <div
                  className={`w-3 h-3 rounded-full transition-all duration-300 ${
                    isLocked
                      ? "bg-primary shadow-[0_0_28px_rgba(70,150,255,1)] scale-[1.65] beacon-locked"
                      : "bg-primary/70 shadow-[0_0_10px_rgba(70,150,255,0.9)] anim-flicker"
                  }`}
                />
                {/* Stem */}
                <div className={`mt-2 w-px transition-all duration-300 ${
                  isLocked
                    ? "h-16 sm:h-22 bg-primary/70 shadow-[0_0_12px_hsl(var(--primary)/0.5)]"
                    : "h-8 sm:h-12 bg-primary/30"
                }`} />

                {/* Label stack — capped width, centered, tiered typography */}
                <div className={`mt-2 flex flex-col items-center gap-1 transition-opacity duration-300 ${
                  isLocked ? "opacity-100" : "opacity-90 group-hover:opacity-100"
                }`}
                  style={{ width: isLocked ? "min(11rem, 40vw)" : "min(8.5rem, 32vw)" }}
                >
                  {/* Tier 1 — index chip */}
                  <div className={`mono tracking-[0.32em] px-1.5 py-[1px] border transition-colors duration-300 ${
                    isLocked
                      ? "text-primary border-primary/80 bg-primary/15 text-[0.55rem] sm:text-[0.6rem] shadow-[0_0_12px_hsl(var(--primary)/0.25)]"
                      : "text-primary/70 border-primary/25 bg-background/40 text-[0.5rem] sm:text-[0.55rem] group-hover:text-primary group-hover:border-primary/60"
                  }`}>
                    {z.index}
                  </div>

                  {/* Tier 2 — title */}
                  <div
                    className={`mono uppercase text-center leading-tight transition-all duration-300 ${
                      isLocked
                        ? "text-primary text-[0.72rem] sm:text-sm tracking-[0.22em] sm:tracking-[0.28em]"
                        : "text-primary/85 text-[0.6rem] sm:text-[0.68rem] tracking-[0.18em] sm:tracking-[0.24em] group-hover:text-primary"
                    }`}
                    style={isLocked ? { textShadow: "0 0 20px hsl(var(--primary) / 0.75)" } : undefined}
                  >
                    {z.label}
                  </div>

                  {/* Tier 3 — sub */}
                  <div className={`mono uppercase text-center leading-tight tracking-[0.2em] sm:tracking-[0.24em] transition-opacity duration-300 ${
                    isLocked
                      ? "text-primary/70 opacity-100 text-[0.5rem] sm:text-[0.55rem]"
                      : "text-muted-foreground opacity-0 group-hover:opacity-70 text-[0.5rem] sm:text-[0.55rem]"
                  }`}
                    style={{
                      display: "-webkit-box",
                      WebkitLineClamp: 2,
                      WebkitBoxOrient: "vertical",
                      overflow: "hidden",
                    }}
                  >
                    {z.sub}
                  </div>
                </div>
              </div>
            </button>
          );
        })}

        {/* Mobile-only: minimal beacons on the panorama */}
        {ZONES.map((z) => {
          const isLocked = lockedZone?.id === z.id;
          return (
            <div
              key={`m-${z.id}`}
              aria-hidden
              className="absolute top-[46%] pointer-events-none md:hidden"
              style={{ left: `${z.pos * 100}%`, transform: "translate(-50%, -50%)" }}
            >
              <div
                className={`w-2 h-2 rounded-full transition-all duration-300 ${
                  isLocked
                    ? "bg-primary shadow-[0_0_20px_rgba(70,150,255,1)] scale-150 beacon-locked"
                    : "bg-primary/60 shadow-[0_0_8px_rgba(70,150,255,0.7)] anim-flicker"
                }`}
              />
            </div>
          );
        })}
      </div>

      {/* Living exterior — subtle sky-life ambient over the whole scene */}
      {/* Wind-swayed tree branches — clipped to a thin outer sliver so they never bleed into the interior */}
      {/* Drifting clouds through the dome oculus / upper glass — clipped, never inside */}

      {/* CAMERA-FIXED OVERLAYS — vignette + top scrim only, no HUD chrome. */}
      <div className="absolute inset-0 pointer-events-none bg-[radial-gradient(ellipse_at_center,transparent_68%,rgba(5,7,10,0.62)_100%)]" />
      <div className="absolute inset-x-0 top-0 h-24 pointer-events-none bg-gradient-to-b from-background/55 to-transparent" />

      <div className="absolute inset-x-0 top-1/2 z-30 flex justify-between px-3 sm:px-6 pointer-events-none">
        <Button variant="outline" size="icon" aria-label="Pan left" title="Pan left" disabled={heading <= 0} onPointerDown={(event) => event.stopPropagation()} onClick={() => stepH(-STEP_H)} className="pointer-events-auto w-12 h-12 bg-background/90 border-primary/60 text-primary"><ChevronLeft className="w-7 h-7" /></Button>
        <Button variant="outline" size="icon" aria-label="Pan right" title="Pan right" disabled={heading >= 1} onPointerDown={(event) => event.stopPropagation()} onClick={() => stepH(STEP_H)} className="pointer-events-auto w-12 h-12 bg-background/90 border-primary/60 text-primary"><ChevronRight className="w-7 h-7" /></Button>
      </div>
      {/* Pan meter + Claims Ledger sit under the top menu, over the skylight, so they never cover bay signs or the kiosk labels. */}
      <div className="absolute top-[4.75rem] inset-x-0 z-30 flex flex-col items-center gap-2 pointer-events-none">
        <Button variant="outline" size="sm" onPointerDown={(event) => event.stopPropagation()} onClick={onOpenClaimsLedger} className="pointer-events-auto bg-background/90 border-primary/60 text-primary mono text-xs"><ListChecks className="w-4 h-4 mr-2" />CLAIMS LEDGER</Button>
        <div className="w-32 h-1 bg-secondary overflow-hidden rounded-sm" role="meter" aria-label="Pan position" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(heading * 100)}>
          <div className="w-1/4 h-full bg-primary" style={{ transform: `translateX(${heading * 300}%)`, transition: dragging ? "none" : "transform 350ms ease" }} />
        </div>
      </div>

      {/* First-time interaction hint */}
      {hintVisible && (
        <div className="absolute top-[9.5rem] inset-x-0 flex justify-center pointer-events-none z-20">
          <div className="mono text-[0.6rem] tracking-[0.32em] text-primary/70 bg-background/50 backdrop-blur-sm border border-primary/20 px-4 py-2 rounded-sm">
            DRAG TO LOOK · ENTER TO ACCESS
          </div>
        </div>
      )}

      <MediaConsole open={mediaConsoleOpen} onClose={() => setMediaConsoleOpen(false)} />

    </section>
  );
};
