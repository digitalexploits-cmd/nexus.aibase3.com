/**
 * Nexus content data
 * ---------------------------------------------
 * All copy, credentials, and evidence records live here so they can be
 * edited without touching component code.
 *
 * TO REPLACE ASSETS:
 *  - Resume: RESUME_URL below points at the Google Drive copy of the
 *    "Chronological AI Technical Solutions Resume v6". Swap the Drive file
 *    ID there to repoint the link.
 *  - Founder headshot: replace /src/assets/founder.jpg (import used in code).
 *  - Credential files: place PDFs/images under /public/credentials/ and set
 *    each credential's `href` below to the matching path.
 *  - Evidence docs: same idea under /public/evidence/.
 */

export const BRAND = {
  company: "AI Base³ Solutions LLC",
  platform: "Nexus",
  founder: "Anthony \u201CTony\u201D McGee",
  tech: "SINE~WaiV State Inspector",
  line: "",
  contactEmail: "briefing@aibase3.solutions",
};

export const RESUME_URL =
  "https://drive.google.com/file/d/1UoFleF2XfsubLeoGt2Cgby1w9HL4Aw6u/view"; // Chronological AI Technical Solutions Resume v6 (Google Drive)

export type BayId = "mission" | "technical" | "capability" | "operations";

export const BAYS: Array<{
  id: BayId;
  index: string;
  code: string;
  title: string;
  subtitle: string;
  status: "LIVE" | "STANDBY" | "RESEARCH" | "ONLINE";
  statusClass: "status-live" | "status-warn" | "status-idle" | "status-research";
  blurb: string;
}> = [
  {
    id: "mission",
    index: "01",
    code: "BAY 01",
    title: "Mission Brief",
    subtitle: "The Founder / Boss",
    status: "LIVE",
    statusClass: "status-live",
    blurb: "Executive dossier, founder record, credentials.",
  },
  {
    id: "technical",
    index: "02",
    code: "BAY 02",
    title: "Sine Wave",
    subtitle: "Algorithm Data Bank",
    status: "RESEARCH",
    statusClass: "status-research",
    blurb: "The algorithm data bank — equations, signal reasoning, validation, and evidence.",
  },
  {
    id: "capability",
    index: "03",
    code: "BAY 03",
    title: "Capability Brief",
    subtitle: "Capability Gallery",
    status: "STANDBY",
    statusClass: "status-warn",
    blurb: "Reliability workflows, pilot framing, commercialization.",
  },
  {
    id: "operations",
    index: "04",
    code: "BAY 04",
    title: "Operations Center",
    subtitle: "Command & Control",
    status: "ONLINE",
    statusClass: "status-idle",
    blurb: "Project state, evidence vault, deployment status.",
  },
];

export const FOUNDER_BIO = `Anthony \u201CTony\u201D McGee is the founder of AI Base\u00B3 Solutions LLC and the creator of Nexus, the operating shell for organizing the company\u2019s technical, commercial, and founder evidence. His work centers on SINE~WaiV State Inspector, a research-stage, physics-informed motor-current inspection system being developed to turn machine signal behavior into structured diagnostic evidence. Tony\u2019s background is rooted in industrial systems, electrical troubleshooting, machine behavior, maintenance reality, and high-pressure problem solving.`;

export const FOUNDER_SUMMARY = {
  title: "Founder / Industrial Systems Problem Solver / SINE~WaiV Creator",
  summary:
    "Builder of AI Base\u00B3 Solutions LLC and Nexus. Focused on industrial signal interpretation, machine-state inspection, technical documentation, commercialization readiness, and practical AI-assisted execution.",
};

export const CORE_STRENGTHS = [
  "Industrial electrical systems",
  "Motor-current reasoning",
  "Signal-path thinking",
  "Maintenance and reliability context",
  "AI-assisted technical execution",
  "Systems troubleshooting",
  "Founder-led product development",
  "Technical writing and proposal development",
  "Commercialization strategy",
  "Rapid prototype orchestration",
];

export const CURRENT_WORK = [
  {
    org: "AI Base\u00B3 Solutions LLC",
    role: "Founder",
    detail: "Company formation, doctrine, evidence discipline, commercialization path.",
  },
  {
    org: "Nexus",
    role: "Operating Shell",
    detail: "Company, evidence, technical demos, and commercialization material.",
  },
  {
    org: "SINE~WaiV State Inspector",
    role: "Research Lead",
    detail: "Research-stage, physics-informed motor-current inspection system.",
  },
];

export const TECHNICAL_FOCUS = [
  "Motor current i(t)",
  "Signal inspection and structured evidence",
  "FFT / frequency-domain reasoning",
  "Artifact-aware inspection framing",
  "Industrial reliability workflows",
  "Evidence labeling and claim discipline",
  "Technical briefing systems",
];

export type Credential = {
  id: string;
  title: string;
  issuer: string;
  category: "Learning" | "Certificate" | "Founder Document" | "Resume" | "White Paper" | "Validation" | "Project";
  year?: string;
  href?: string;
};

export const RESUME_AVAILABLE = false; // flip to true once /public/resume/ has the file

const cert = (id: string, title: string, issuer: string, file: string): Credential => ({
  id,
  title,
  issuer,
  category: "Certificate",
  year: "2026",
  href: `/credentials/${file}`,
});

export const CREDENTIALS: Credential[] = [
  // Google
  cert("g01", "Google AI Essentials", "Google", "google-ai-essentials.pdf"),
  cert("g02", "Google AI Professional Certificate", "Google", "google-ai-pro.pdf"),
  cert("g03", "Google Prompting Essentials", "Google", "google-prompting-master.pdf"),
  cert("g04", "Start Writing Prompts like a Pro", "Google", "google-prompt-master.pdf"),
  cert("g05", "AI for App Building", "Google", "google-ai-app-building.pdf"),
  cert("g06", "AI for Brainstorming and Planning", "Google", "google-ai-brainstorming-planning.pdf"),
  cert("g07", "AI for Writing and Communicating", "Google", "google-ai-communication-writing.pdf"),
  cert("g08", "Use AI as a Creative or Expert Partner", "Google", "google-ai-creative-expert.pdf"),
  cert("g09", "Design Prompts for Everyday Work Tasks", "Google", "google-ai-everyday-work-tasks.pdf"),
  cert("g10", "AI Fundamentals", "Google", "google-ai-fundamentals.pdf"),
  cert("g11", "AI for Research and Insights", "Google", "google-ai-research.pdf"),
  cert("g12", "AI for Content Creation", "Google", "google-content-creation.pdf"),
  cert("g13", "AI for Data Analysis", "Google", "google-data-analysis.pdf"),
  cert("g14", "Speed Up Data Analysis and Presentation Building", "Google", "google-data-analysis-presentation-building.pdf"),
  cert("g15", "Uncover Your Transferable Skills with AI", "Google", "google-transferable-skills.pdf"),
  cert("g16", "Foundations of User Experience (UX) Design", "Google", "google-ux-design.pdf"),

  // Google Cloud
  cert("gc01", "Introduction to Generative AI Learning Path", "Google Cloud", "gen-ai-learning-path.pdf"),
  cert("gc02", "Introduction to Generative AI", "Google Cloud", "google-gen-ai.pdf"),
  cert("gc03", "Gen AI: Beyond the Chatbot", "Google Cloud", "google-beyond-chatbots.pdf"),
  cert("gc04", "Gen AI: Navigate the Landscape", "Google Cloud", "google-gen-ai-navigating.pdf"),
  cert("gc05", "Gen AI: Unlock Foundational Concepts", "Google Cloud", "google-unlock-foundational-concepts.pdf"),
  cert("gc06", "Gen AI Agents: Transform Your Organization", "Google Cloud", "google-gen-ai-agents-organization.pdf"),
  cert("gc07", "Gen AI Apps: Transform Your Work", "Google Cloud", "google-gen-ai-apps-for-work.pdf"),
  cert("gc08", "Introduction to Large Language Models", "Google Cloud", "google-intro-llms.pdf"),
  cert("gc09", "Introduction to Responsible AI", "Google Cloud", "google-responsible-ai-1.pdf"),
  cert("gc10", "Responsible AI: Applying AI Principles with Google Cloud", "Google Cloud", "google-responsible-ai-2.pdf"),

  // Anthropic
  cert("a01", "AI Fundamentals with Claude \u2014 Collaboration", "Anthropic", "anthropic-claude-collaboration.pdf"),
  cert("a02", "AI Fundamentals with Claude \u2014 Mastery", "Anthropic", "anthropic-claude-master.pdf"),

  // Coursera
  cert("cs01", "Coursera Verified Certificate", "Coursera", "coursera-3bwz2j6k2jh7.pdf"),

  // Coursiv
  cert("cv01", "Claude", "Coursiv", "coursiv-claude.pdf"),
  cert("cv02", "ChatGPT", "Coursiv", "coursiv-chatgpt.pdf"),
  cert("cv03", "ChatGPT: Deep Dive", "Coursiv", "coursiv-chatgpt-deep-dive.pdf"),
  cert("cv04", "Gemini", "Coursiv", "coursiv-gemini.pdf"),
  cert("cv05", "Perplexity", "Coursiv", "coursiv-perplexity.pdf"),
  cert("cv06", "Midjourney", "Coursiv", "coursiv-midjourney.pdf"),
  cert("cv07", "Stable Diffusion", "Coursiv", "coursiv-stable-diffusion.pdf"),
  cert("cv08", "Jasper AI", "Coursiv", "coursiv-jasper.pdf"),
  cert("cv09", "Lovable", "Coursiv", "coursiv-lovable.pdf"),
];

export const CREDENTIAL_ISSUER_ORDER: string[] = [
  "Google",
  "Google Cloud",
  "Anthropic",
  "Coursera",
  "Coursiv",
];

// ============================================================
// DOCUMENTS — per-bay document shelves rendered by DocumentShelf
// ============================================================
export type DocKind = "pdf" | "image" | "video" | "html" | "text";
export type DocItem = {
  id: string;
  title: string;
  bay: BayId;
  kind: DocKind;
  href: string;
  description?: string;
  date?: string;
  featured?: boolean;
  category?: string;
  thumb?: string;
  stats?: Array<{ label: string; value: string }>;
};

export const DOCUMENTS: DocItem[] = [
  // CAPABILITY
  { id: "c_nsf", title: "NSF SBIR Phase I — Full Draft (Canonical)", bay: "capability", kind: "pdf", href: "/proposals/nsf-sbir-phase1-canonical.pdf", category: "Proposal", featured: true },
  { id: "c_sbir2", title: "SBIR Proposal (2026-07-01)", bay: "capability", kind: "pdf", href: "/proposals/sbir-proposal-2026-07-01.pdf", category: "Proposal", date: "2026-07-01" },
  { id: "c_app_value", title: "Value Architecture — Interactive Proof", bay: "capability", kind: "html", href: "/apps/value-presentation.html", category: "Live App", description: "Compare legacy fixed-window processing against the SINE~WaiV approach across fault severities." },
  { id: "c_app_research", title: "Research Horizon", bay: "capability", kind: "html", href: "/apps/research-horizon.html", category: "Brief", description: "One-page research brief on the program horizon." },

  // TECHNICAL — Doctrine videos (Sine Wave / Algorithm Data Bank)
  { id: "t_decoding", title: "Decoding the Invisible Factory", bay: "technical", kind: "video", href: "/__l5e/assets-v1/8b99b4ab-93a9-4e37-a64a-4b795e669bce/Decoding_the_Invisible_Factory.mp4", category: "Doctrine", description: "Doctrine reel on turning motor-current noise into signal.", featured: true },
  { id: "t_134hours", title: "134 Hours of Warning · Deterministic Motor Faults", bay: "technical", kind: "video", href: "/__l5e/assets-v1/e9bc8b44-813f-4d20-bf20-90202e1e779e/134_Hours_of_Warning_Extracting_Deterministic_Motor_Faults_fro.mp4", category: "Doctrine", description: "Deterministic fault extraction lead-time walkthrough." },
  { id: "t_vfd", title: "Extracting Signal from VFD Noise · SINE~WaiV", bay: "technical", kind: "video", href: "/__l5e/assets-v1/15b6ec13-a4b8-467f-b54f-ee1e1de692c1/Extracting_Signal_from_VFD_Noise_The_SINE-WaiV_Doctrine_1.mp4", category: "Doctrine", description: "Signal recovery from VFD-driven current." },
  { id: "t_app_demo", title: "SINE~WaiV Interactive Demo", bay: "technical", kind: "html", href: "/apps/sinewaiv-demo.html", category: "Live App", featured: true, description: "Working demo — sliders drive a live spectrum, health score, and remaining-life readout." },
  { id: "t_app_engine", title: "ESA Engine v3.1 — Analysis Workbench", bay: "technical", kind: "html", href: "/apps/esa-engine.html", category: "Live App", description: "The full workbench: motor and bearing parameters, signal-file upload, live fault-frequency computation, tabbed spectrum and report views." },
  { id: "t_app_sentry", title: "Sentry — Live Sensor Terminal", bay: "technical", kind: "html", href: "/apps/sentry.html", category: "Live App", description: "Live sensor demo using your device microphone and magnetometer. Best experienced on a phone in Chrome." },

  // OPERATIONS
  { id: "o_paderborn", title: "Official Paderborn Validation Results", bay: "operations", kind: "pdf", href: "/evidence/paderborn-validation-results.pdf", category: "Validation", featured: true,
    stats: [{ label: "SNR", value: "+24.6 dB" }, { label: "Kurtosis", value: "669.71" }] },
  { id: "o_femto", title: "IEEE PHM 2012 FEMTO Bearing Diagnostic Results", bay: "operations", kind: "pdf", href: "/evidence/ieee-phm-femto-bearing-results.pdf", category: "Validation",
    stats: [{ label: "Dataset", value: "FEMTO PHM 2012" }, { label: "Class", value: "Bearing" }] },
  { id: "o_evmanifest", title: "NSF Evidence Manifest", bay: "operations", kind: "text", href: "/evidence/nsf-evidence-manifest.txt", category: "Evidence" },
  { id: "o_app_report", title: "Motor Intelligence Report — Sample", bay: "operations", kind: "html", href: "/apps/motor-intelligence-report.html", category: "Sample Report", description: "A sample of the report product: fault-energy metrics, severity placement, failure window, recommended actions." },
  { id: "o_app_dashboard", title: "ESA Dashboard — Sample Scenario", bay: "operations", kind: "html", href: "/apps/esa-dashboard.html", category: "Live App", description: "Multi-view ESA dashboard: findings, FFT analyzer, work-order generator, war room. A worked example with illustrative data, labeled as a sample scenario." },

  // OPERATIONS — Field cinematics
  { id: "o_cin_1304", title: "Field Cinematic · 1304", bay: "operations", kind: "video", href: "/__l5e/assets-v1/bc68d4ac-2180-4143-b590-cadf845fe7d0/grok-video-1304fff2-9357-46c5-81ff-6a57bfc5b7d6.mp4", category: "Cinematics" },
  { id: "o_cin_7110", title: "Field Cinematic · 7110", bay: "operations", kind: "video", href: "/__l5e/assets-v1/30ac6859-baa2-4c5d-a2df-d09d2907be56/grok-video-7110fcb2-fb54-4bff-9ecb-38b839bc3657.mp4", category: "Cinematics" },
  { id: "o_cin_b672", title: "Field Cinematic · B672", bay: "operations", kind: "video", href: "/__l5e/assets-v1/3956d476-7532-4685-978a-0d6850099b8d/grok-video-b6725d81-0e6b-47ee-8eb7-add63ddae473.mp4", category: "Cinematics" },
  { id: "o_cin_d4", title: "Field Cinematic · D4", bay: "operations", kind: "video", href: "/__l5e/assets-v1/70e23ab7-91bf-4656-92c2-fed49f1846cb/grok-video-d4.mp4", category: "Cinematics" },
];

export const documentsForBay = (bay: BayId): DocItem[] => {
  const items = DOCUMENTS.filter((d) => d.bay === bay);
  return items.sort((a, b) => Number(!!b.featured) - Number(!!a.featured));
};

export type EvidenceStatus =
  | "Observed"
  | "Prototype"
  | "Hypothesis"
  | "Validation Needed"
  | "Commercial Candidate"
  | "Research Stage";

export type EvidenceCard = {
  id: string;
  title: string;
  type: string;
  bay: "01" | "02" | "03" | "04";
  status: EvidenceStatus;
  claim: string;
  audience: "Investor" | "Partner" | "Customer" | "Technical" | "Public";
  cta: string;
  href?: string;
};

export const EVIDENCE: EvidenceCard[] = [
  {
    id: "e1",
    title: "Founder Dossier",
    type: "Document",
    bay: "01",
    status: "Observed",
    claim: "Founder record and credential set as presented.",
    audience: "Investor",
    cta: "Open Dossier",
    href: "https://drive.google.com/file/d/1Uq0B5PDuYdBIPB-s1PmRf8tC9z4cUWzX/view?usp=drivesdk",
  },
  {
    id: "e2",
    title: "SINE~WaiV Concept Note",
    type: "White Paper",
    bay: "02",
    status: "Research Stage",
    claim: "Physics-informed motor-current inspection framing. No field validation claimed.",
    audience: "Technical",
    cta: "Open Concept Note",
    href: "https://drive.google.com/file/d/19FN-bqwlHNfTMLit_QKsfZzdaPTkj2TB/view?usp=drivesdk",
  },
  {
    id: "e3",
    title: "Signal-Path Diagram",
    type: "Diagram",
    bay: "02",
    status: "Prototype",
    claim: "Illustrative signal path. Illustrative only \u2014 not a validated system diagram.",
    audience: "Technical",
    cta: "Open Diagram",
    href: "https://drive.google.com/file/d/1R6RQ2A7tU1A-05lp1T2kclQBn9yk-dVz/view?usp=drivesdk",
  },
  {
    id: "e4",
    title: "FFT Reasoning Sketch",
    type: "Analysis",
    bay: "02",
    status: "Hypothesis",
    claim: "Frequency-domain reasoning sketch. Requires validation before use as evidence.",
    audience: "Technical",
    cta: "Open Sketch",
    href: "https://drive.google.com/file/d/1WZpnYe7caSb282tuCd1aRaXm3TzRpiMD/view?usp=drivesdk",
  },
  {
    id: "e5",
    title: "Reliability Workflow Map",
    type: "Workflow",
    bay: "03",
    status: "Validation Needed",
    claim: "Candidate workflow for maintenance decision support. Not yet piloted.",
    audience: "Customer",
    cta: "Open Workflow",
    href: "https://drive.google.com/file/d/192Dgd9tSHkgpKNnomIEMd2f7UJpfOdlo/view?usp=drivesdk",
  },
  {
    id: "e6",
    title: "Pilot Candidate Brief",
    type: "Brief",
    bay: "03",
    status: "Commercial Candidate",
    claim: "Framing document for prospective pilot engagements.",
    audience: "Partner",
    cta: "Open Brief",
    href: "https://drive.google.com/file/d/1JRHxJRIs2pRL7GcHeT4UC2yeuuBqXeaN/view?usp=drivesdk",
  },
  {
    id: "e7",
    title: "Nexus Platform Status",
    type: "Status",
    bay: "04",
    status: "Observed",
    claim: "Current deployment state of the Nexus operating shell.",
    audience: "Public",
    cta: "Open Status",
    href: "https://drive.google.com/file/d/1JrNMF0p9K4l604BJ6BgKMWit7L3FTmNy/view?usp=drivesdk",
  },
  {
    id: "e8",
    title: "Commercialization Pathway",
    type: "Strategy",
    bay: "04",
    status: "Prototype",
    claim: "Draft commercialization pathway document.",
    audience: "Investor",
    cta: "Open Pathway",
    href: "https://drive.google.com/file/d/1ltrM69dL4nuPo9S4uulQiz4_CVB6UD5j/view?usp=drivesdk",
  },
];

export const EVIDENCE_STATUSES: EvidenceStatus[] = [
  "Observed",
  "Prototype",
  "Hypothesis",
  "Validation Needed",
  "Commercial Candidate",
  "Research Stage",
];
