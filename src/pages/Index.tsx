import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Rotunda } from "@/components/nexus/Rotunda";
import { BayShell } from "@/components/nexus/BayShell";
import { EvidenceVault } from "@/components/nexus/EvidenceVault";
import { ClaimsLedger } from "@/components/nexus/ClaimsLedger";
import { ClaimsLedgerPromotion } from "@/components/nexus/ClaimsLedgerPromotion";
import { Contact } from "@/components/nexus/Contact";
import { BottomBar, TopBar } from "@/components/nexus/Chrome";
import { IntroOverlay } from "@/components/nexus/IntroOverlay";
import { BayTransition, type TransitionKind } from "@/components/nexus/BayTransition";

import { BAYS, type BayId } from "@/data/content";
import { pickTransition } from "@/data/transitions";
import { prefersReducedMotion } from "@/lib/audio";
import bay04Hero from "@/assets/bay-04-operations-center-hero-v4.jpg.asset.json";
import bay01Hero from "@/assets/bay-01-mission-brief-hero-v2.jpg.asset.json";
import bay02Hero from "@/assets/bay-02-technical-brief-hero-v2.jpg.asset.json";
import bay03Hero from "@/assets/bay-03-capability-brief-hero-v5.jpg.asset.json";

const HERO_IMAGES: Record<BayId, string> = {
  mission: bay01Hero.url,
  technical: bay02Hero.url,
  capability: bay03Hero.url,
  operations: bay04Hero.url,
};

const BAY_ACCENTS: Record<BayId, string> = {
  mission: "#d4a84a",
  technical: "#e8c46b",
  capability: "#b8892d",
  operations: "#f0d78c",
};

const BAY_AMBIENT: Record<BayId, string> = {
  mission: "ON RECORD",
  technical: "CALIBRATED",
  capability: "ON DISPLAY",
  operations: "MONITORED · LIVE",
};

const BAY_WINDOW_RECT: Record<BayId, { top: number; right: number; bottom: number; left: number; branchLeft?: boolean; branchRight?: boolean }> = {
  mission: { top: 3, right: 0, bottom: 22, left: 36, branchRight: true },
  technical: { top: 8, right: 0, bottom: 45, left: 28, branchRight: true },
  capability: { top: 4, right: 0, bottom: 48, left: 30, branchLeft: true, branchRight: true },
  operations: { top: 3, right: 55, bottom: 22, left: 2, branchLeft: true },
};

/** Screen-reader description of each bay's hero scene. Bays without an
 *  entry here keep the generic "workstation with monitors" description. */
const BAY_HERO_ALT: Partial<Record<BayId, string>> = {
  mission: "Bay 01 Mission Brief founder office with a desk before a glass wall overlooking a ballpark, the St. Louis skyline and the Gateway Arch, under signage reading BAY 01 MISSION BRIEF / FOUNDER OFFICE",
  technical: "Bay 02 Technical Brief technical lab with the Gateway Arch over parkland and the river",
  capability: "Bay 03 Capability Brief briefing room overlooking a river bend with a distant racetrack on the far shore",
  operations:
    "Bay 04 Operations Center command and control room with a curved glass wall, a river view beyond it, a row of monitors on the console, and signage reading BAY 04 OPERATIONS CENTER / COMMAND & CONTROL",
};

const BAY_TAGLINE: Record<BayId, [string, string]> = {
  mission: ["", ""],
  technical: ["Inspect the signal.", ""],
  capability: ["Frame the capability.", "Not the hype."],
  operations: ["Command the shell.", "Route the evidence."],
};

type View = "home" | BayId;

const VIEW_HASH: Record<View, string> = {
  home: "",
  mission: "#mission",
  technical: "#technical",
  capability: "#capability",
  operations: "#operations",
};

const TRANSITION_BG: Record<View | "vault", string> = {
  home: "/media/transitions/transition-rotunda.jpg",
  mission: "/media/transitions/transition-mission.jpg",
  technical: "/media/transitions/transition-technical.jpg",
  capability: "/media/transitions/transition-capability.jpg",
  operations: "/media/transitions/transition-operations.jpg",
  vault: "/media/transitions/transition-vault.jpg",
};

const hashToView = (h: string): View => {
  const clean = h.replace("#", "");
  if (["mission", "technical", "capability", "operations"].includes(clean)) return clean as View;
  return "home";
};

const bayLabel = (id: BayId) => BAYS.find((b) => b.id === id)?.title ?? id.toUpperCase();

const Index = () => {
  const navigate = useNavigate();
  const [view, setView] = useState<View>(() => hashToView(window.location.hash));
  const [vaultOpen, setVaultOpen] = useState(false);
  const [ledgerOpen, setLedgerOpen] = useState(false);
  const [returnToLedgerTrigger, setReturnToLedgerTrigger] = useState(false);
  const openClaimsLedger = useCallback(() => {
    setReturnToLedgerTrigger(vaultOpen);
    setVaultOpen(false);
    setLedgerOpen(true);
  }, [vaultOpen]);
  const [introDone, setIntroDone] = useState(false);
  const [transition, setTransition] = useState<{ label: string; kind: TransitionKind; bgImage?: string; bgVideo?: string; code?: string; tag?: string; durationMs?: number } | null>(null);

  const syncFromHash = useCallback(() => {
    const h = window.location.hash;
    if (h === "#vault") {
      setVaultOpen(true);
      return;
    }
    const next = hashToView(h);
    setView((prev) => (prev === next ? prev : next));
  }, []);

  useEffect(() => {
    const onHash = () => {
      syncFromHash();
      window.scrollTo({ top: 0, behavior: "auto" });
    };
    window.addEventListener("hashchange", onHash);
    if (window.location.hash === "#vault") setVaultOpen(true);
    return () => window.removeEventListener("hashchange", onHash);
  }, [syncFromHash]);

  const commitView = useCallback((next: View) => {
    const targetHash = VIEW_HASH[next];
    setView(next);
    if (window.location.hash !== targetHash) {
      if (targetHash === "") {
        const url = window.location.pathname + window.location.search;
        navigate(url);
      } else {
        window.location.hash = targetHash;
      }
    }
    window.scrollTo({ top: 0, behavior: "auto" });
  }, [navigate]);

  // 6.5-second controlled sequence:
  // 0.0–1.2 camera motion · 1.2–2.0 mechanical seal + hidden swap
  // 2.0–5.0 clean clip viewing · 5.0–6.5 reveal into the live destination.
  const CINEMATIC_MS = 6500;
  const CINEMATIC_SWAP = 2000;

  const bgFor = useCallback((v: View | "vault"): string => {
    if (v === "home") return "/nexus-rotunda-new.jpg";
    if (v === "vault") return TRANSITION_BG.vault;
    return HERO_IMAGES[v as BayId];
  }, []);

  const runTransition = useCallback((label: string, kind: TransitionKind, next: View, code?: string) => {
    if (prefersReducedMotion()) {
      commitView(next);
      return;
    }
    const piece = pickTransition();
    setTransition({
      label,
      kind,
      code,
      bgVideo: piece.video,
      bgImage: piece.image ?? bgFor(next),
      tag: piece.tag ?? "NEXUS TRANSIT",
      durationMs: CINEMATIC_MS,
    });
    window.setTimeout(() => commitView(next), CINEMATIC_SWAP);
  }, [commitView, bgFor]);

  const goHome = useCallback(() => {
    if (view === "home") return;
    runTransition("ROTUNDA", "retreat", "home", "ATRIUM · 00");
  }, [view, runTransition]);

  const goBay = useCallback((id: BayId) => {
    if (view === id) return;
    const bay = BAYS.find((b) => b.id === id);
    runTransition(bayLabel(id), "advance", id, bay?.code);
  }, [view, runTransition]);

  const openVault = useCallback(() => {
    setReturnToLedgerTrigger(false);
    if (prefersReducedMotion()) {
      setVaultOpen(true);
      return;
    }
    const piece = pickTransition();
    setTransition({
      label: "EVIDENCE VAULT",
      kind: "advance",
      code: "SUB-LEVEL · V",
      bgVideo: piece.video,
      bgImage: piece.image ?? bgFor("vault"),
      tag: piece.tag ?? "NEXUS TRANSIT",
      durationMs: CINEMATIC_MS,
    });
    window.setTimeout(() => setVaultOpen(true), CINEMATIC_SWAP);
  }, [bgFor]);

  const closeVault = useCallback((open: boolean) => {
    if (open) {
      setVaultOpen(true);
      return;
    }
    if (prefersReducedMotion()) {
      setVaultOpen(false);
      return;
    }
    const label = view === "home" ? "ROTUNDA" : bayLabel(view as BayId);
    const bay = view !== "home" ? BAYS.find((b) => b.id === view) : undefined;
    const code = view === "home" ? "ATRIUM · 00" : bay?.code;
    const piece = pickTransition();
    setTransition({
      label,
      kind: "retreat",
      code,
      bgVideo: piece.video,
      bgImage: piece.image ?? bgFor(view),
      tag: piece.tag ?? "NEXUS TRANSIT",
      durationMs: CINEMATIC_MS,
    });
    window.setTimeout(() => setVaultOpen(false), CINEMATIC_SWAP);
  }, [view, bgFor]);

  const goContact = useCallback(() => {
    document.getElementById("contact")?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, []);

  const handleIntroComplete = useCallback(() => {
    try {
      sessionStorage.setItem("nexus:intro", "done");
    } catch {
      // Ignore storage restrictions.
    }
    const entryHash = window.location.hash;
    if (entryHash === "#mission") commitView("mission");
    else if (entryHash !== "#contact") commitView("home");
    setIntroDone(true);
    if (entryHash === "#contact") {
      window.requestAnimationFrame(() => {
        document.getElementById("contact")?.scrollIntoView({ behavior: "auto", block: "start" });
      });
    }
  }, [commitView]);

  return (
    <div className="min-h-screen flex flex-col">
      <TopBar
        view={view}
        currentBay={view}
        onHome={goHome}
        onBay={goBay}
        onOpenVault={openVault}
      />
      <main>
        {view === "home" && (
          <>
            <Rotunda onSelect={goBay} onOpenVault={openVault} onOpenClaimsLedger={openClaimsLedger} />
            <ClaimsLedgerPromotion onOpenClaimsLedger={openClaimsLedger} />
          </>
        )}
        {view !== "home" && (
          <div key={view} className="anim-bay-enter">
            <BayShell
              bayId={view}
              heroImage={HERO_IMAGES[view]}
              heroAlt={BAY_HERO_ALT[view]}
              tagline={BAY_TAGLINE[view]}
              ambient={BAY_AMBIENT[view]}
              accent={BAY_ACCENTS[view]}
              lightingControls={view === "mission"}
              windowRect={BAY_WINDOW_RECT[view]}
              onOpenVault={openVault}
              onContact={goContact}
            />
          </div>
        )}
        <Contact />
      </main>

      <BottomBar />
      <EvidenceVault
        open={vaultOpen}
        onOpenChange={closeVault}
        onReturnToRotunda={goHome}
        onOpenClaimsLedger={openClaimsLedger}
        returnToLedgerTrigger={returnToLedgerTrigger}
      />
      <ClaimsLedger open={ledgerOpen} onOpenChange={setLedgerOpen} onReturnToVault={returnToLedgerTrigger ? () => setVaultOpen(true) : undefined} />

      {transition && (
        <BayTransition
          label={transition.label}
          kind={transition.kind}
          bgImage={transition.bgImage}
          bgVideo={transition.bgVideo}
          code={transition.code}
          tag={transition.tag}
          durationMs={transition.durationMs}
          onDone={() => setTransition(null)}
        />
      )}

      {!introDone && <IntroOverlay onComplete={handleIntroComplete} />}
    </div>
  );
};

export default Index;
