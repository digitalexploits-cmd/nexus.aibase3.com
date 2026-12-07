import type { ProposalSection, ProposalStat } from "@/components/nexus/ProposalWalkthrough";

export const NSF_PITCH_STATUS = "NSF SBIR Project Pitch #00113162 — submitted June 2, 2026. Outcome: NSF declined to invite a full proposal. A submitted pitch, not a funded award.";

export const NSF_WALKTHROUGH_NOTE = `${NSF_PITCH_STATUS} This walkthrough documents the process and what was learned: keep claims bounded, keep dataset domains distinct, and state validation conditions explicitly.`;

export const NSF_PROPOSAL_STATS: ProposalStat[] = [
  { label: "Solicitation", value: "NSF 26-510" },
  { label: "Project Pitch", value: "#00113162" },
  { label: "Proposed ask", value: "$305,000" },
  { label: "Proposed period", value: "12 months" },
  { label: "Submitted", value: "June 2, 2026" },
  { label: "Outcome", value: "Full proposal not invited" },
];

export const NSF_PROPOSAL_SECTIONS: ProposalSection[] = [
  {
    id: "objective",
    part: "PART I · SPECIFIC AIMS",
    title: "Objective",
    patched: true,
    summary:
      "The draft proposed evaluating the technical feasibility of SINE~WaiV as a candidate software-defined diagnostic architecture for current-domain spectral-state estimation. It proposed testing whether motor stator current could support fault-relevant degradation observability under controlled validation conditions, addressing the cost and scalability barriers of vibration-sensor networks.",
  },
  {
    id: "premise",
    part: "PART I · SPECIFIC AIMS",
    title: "Disruptive Premise",
    patched: true,
    summary:
      "The draft examined whether existing electrical measurement infrastructure could support a software-defined diagnostic architecture that reduced dependence on added asset-mounted sensing hardware for selected motor-health monitoring tasks.",
  },
  {
    id: "aim1",
    part: "PART I · SPECIFIC AIMS",
    title: "Aim 1 — Spectral Separation vs. Fixed-Window Baseline",
    patched: true,
    summary:
      "The draft proposed evaluating the mixed-radix spectral-estimation framework on Paderborn University KAt current-channel data against a fixed-window spectral baseline. It specified statistically documented measurement of fault-relevant spectral separation (SNR, distributional metrics), with uncertainty and limitations reported.",
  },
  {
    id: "aim2",
    part: "PART I · SPECIFIC AIMS",
    title: "Aim 2 — Robustness Under VFD Artifacts",
    patched: true,
    summary:
      "The draft proposed evaluating robustness under controlled, synthetic VFD artifact injection based on documented industrial PWM switching-frequency ranges. It specified measurement of whether fault-relevant feature stability was preserved under non-sinusoidal switching noise.",
  },
  {
    id: "aim3",
    part: "PART I · SPECIFIC AIMS",
    title: "Aim 3 — Edge Computational Feasibility",
    patched: true,
    summary:
      "The draft proposed quantifying computational feasibility by benchmarking execution latency, memory overhead, and estimated power feasibility on ARM Cortex-M7 class microprocessors against a ≤40 mW target.",
  },
  {
    id: "innovation",
    part: "PART II",
    title: "Innovation & Significance",
    patched: true,
    summary:
      "The draft framed stator current as an electromagnetically coupled observation channel for selected fault-relevant mechanical state variables. It proposed testing whether a mixed-radix spectral-estimation approach improved separation of weak current-domain fault features from VFD-related electrical artifacts.",
  },
  {
    id: "commercialization",
    part: "PART II-B",
    title: "Commercialization Plan",
    summary:
      "The draft outlined two deployment modes: Mode A was a pure software layer for facilities with existing current-data capture, delivered as SaaS via Nexus. Mode II covered Phase II Spectral Guardian Dot autonomous sensing nodes for facilities lacking data infrastructure — notably hazardous / ATEX-rated environments. Its three-phase path was Phase I algorithm validation, Phase II field validation and beta deployment, and Phase III fleet-scale licensing.",
  },
  {
    id: "methodology",
    part: "PART III",
    title: "Technical Methodology",
    summary:
      "The draft organized three sequential Specific Aims, each gating entry to the next, anchored to native electrical-domain data. Its central hypothesis was that a 1,728-point mixed-radix (2^6 × 3^3) sub-window spectral estimator, adaptively steered, could achieve better fault-sideband isolation than conventional global FFT at edge-compatible computational cost.",
  },
  {
    id: "stats",
    part: "PART IV",
    title: "Statistical Grounding",
    summary:
      "The draft specified dual-stage statistical verification: an RLS-filter-based dynamic confidence interval on each state estimate, plus a distributional benchmark (Kolmogorov–Smirnov test, KL divergence) comparing SINE~WaiV output against the FFT baseline. It was designed to characterize a defensible performance envelope rather than a single-figure claim.",
  },
];
