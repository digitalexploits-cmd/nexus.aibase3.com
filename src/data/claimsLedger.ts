import { EVIDENCE, type EvidenceStatus } from "./content";
import { VALIDATION_BARS } from "./validation";
import manifest from "../../public/evidence/nsf-evidence-manifest.txt?raw";

export const CLAIM_SOURCES = ["Evidence Vault", "Bay 02 validation", "NSF evidence manifest"] as const;
export type ClaimSource = (typeof CLAIM_SOURCES)[number];
export interface LedgerClaim {
  id: string;
  title: string;
  status: EvidenceStatus;
  description: string;
  evidenceBasis: string;
  changeCondition: string;
  source: ClaimSource;
  href?: string;
}
const vaultConditions: Record<string, string> = {
  e1: "An updated or corrected dossier record.",
  e2: "Field validation of the concept-note framing.",
  e3: "Validation of the signal path as a system diagram.",
  e4: "Validation of the FFT reasoning.",
  e5: "A completed pilot evaluation of the workflow (a future condition, not a claim that one exists).",
  e6: "An approved brief and a prospective engagement proceeding (a future condition, not a claim that one exists).",
  e7: "A change in the deployment state, recorded in an updated status record.",
  e8: "Finalization/approval of the pathway document.",
};
const validationDetails = [
  { basis: "Paderborn KAt phase currents (N15_M07) as primary target.", condition: "Completed analysis of the reference run, plus a named independent validator." },
  { basis: "Comparison against conventional fixed-window spectral methods.", condition: "A defined baseline, equal observation conditions, reproducible metrics, and a documented analysis protocol." },
  { basis: "Performance under VFD-related noise, switching artifacts, and industrial electrical interference.", condition: "Controlled artifact injection, stress testing, and degradation measurements." },
  { basis: "Separation between fault-relevant and baseline/noise conditions.", condition: "SNR, distributional tests, confidence intervals, and repeatability checks." },
  { basis: "Whether the architecture can run within practical edge-compute constraints.", condition: "A compute benchmark, memory estimate, power estimate, and hardware target definition." },
];
const manifestConditions = [
  "Final review, qualified so it must not be described as current-domain proof.",
  "Final review confirming channel, decimation, and processing details.",
  "Bounded use confirmed; field-deployment evidence would be needed before implying field deployment proof.",
  "Title, company, permission, and an approved letter.",
];
const manifestRows = manifest.split("\n").filter((line) => line.startsWith("| ") && !line.startsWith("| Evidence item"));

export const CLAIMS_LEDGER: LedgerClaim[] = [
  ...EVIDENCE.map((item): LedgerClaim => ({
    id: item.id,
    title: `${item.id.toUpperCase()} ${item.title}`,
    status: item.status,
    description: item.claim,
    evidenceBasis: `Vault ${item.id.toUpperCase()}, ${item.type}, Bay ${item.bay}, ${item.audience} audience.`,
    changeCondition: vaultConditions[item.id] ?? "",
    source: "Evidence Vault",
    href: item.href,
  })),
  ...VALIDATION_BARS.map((bar, i): LedgerClaim => ({
    id: `validation-${i + 1}`,
    title: bar.label,
    status: "Validation Needed",
    description: `${bar.status}, ${bar.value}% reported progress — not a validated result.`,
    evidenceBasis: validationDetails[i]?.basis ?? "",
    changeCondition: validationDetails[i]?.condition ?? "",
    source: "Bay 02 validation",
  })),
  {
    id: "dataset-boundaries",
    title: "Dataset boundaries (Bay 02)",
    status: "Observed",
    description: "Paderborn University is the primary current-domain validation target; NASA IMS is accelerometer-domain reference only, not current-domain proof; XJTU-SY is inactive unless formally reintroduced via Decision Log.",
    evidenceBasis: "Bay 02 Dataset Boundaries, enforced.",
    changeCondition: "A formal reintroduction via Decision Log (for XJTU-SY) or a change to the stated boundaries.",
    source: "Bay 02 validation",
  },
  ...manifestRows.map((line, i): LedgerClaim => {
    const [title, source, domain, status, used, safe] = line.split("|").slice(1, -1).map((cell) => cell.trim());
    return {
      id: `manifest-${i + 1}`,
      title,
      status: "Validation Needed",
      description: `Manifest status: ${status}; Used in proposal? ${used}; ${safe}.${i === 3 ? " This is NOT a pilot claim — it is pending permission only." : ""}`,
      evidenceBasis: `${source}; ${domain}.`,
      changeCondition: manifestConditions[i] ?? "",
      source: "NSF evidence manifest",
      href: "/evidence/nsf-evidence-manifest.txt",
    };
  }),
];
export const CLAIM_STATUSES = [...new Set(CLAIMS_LEDGER.map((claim) => claim.status))];
export function filterClaims(status: EvidenceStatus | "All", source: ClaimSource | "All", query: string): LedgerClaim[] {
  const search = query.trim().toLowerCase();
  return CLAIMS_LEDGER.filter((row) =>
    (status === "All" || row.status === status) &&
    (source === "All" || row.source === source) &&
    (!search || [row.title, row.status, row.description, row.evidenceBasis, row.changeCondition, row.source].some((value) => value.toLowerCase().includes(search)))
  );
}
