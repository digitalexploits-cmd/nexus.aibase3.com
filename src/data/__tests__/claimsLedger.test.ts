import { describe, expect, it } from "vitest";
import { CLAIMS_LEDGER, filterClaims } from "../claimsLedger";
import { EVIDENCE, RESUME_URL } from "../content";
import { REPORTED_VALIDATION } from "../validation";
import { PAN_STEP, panoramaSize } from "@/lib/panorama";

const titles = ["E1 Founder Dossier", "E2 SINE~WaiV Concept Note", "E3 Signal-Path Diagram", "E4 FFT Reasoning Sketch", "E5 Reliability Workflow Map", "E6 Pilot Candidate Brief", "E7 Nexus Platform Status", "E8 Commercialization Pathway", "Current-Domain Signal Validation", "Baseline Comparison", "VFD Robustness", "Statistical Separation", "Edge Feasibility", "Dataset boundaries (Bay 02)", "NASA IMS benchmark notes", "Paderborn current-channel notes", "Synthetic VFD artifact tests"];

describe("Claims Ledger source boundaries", () => {
  it("seeds exactly the specified seventeen claims", () => expect(CLAIMS_LEDGER.map((row) => row.title)).toEqual(titles));
  it("preserves each vault status including Commercial Candidate", () => expect(CLAIMS_LEDGER.slice(0, 8).map((row) => row.status)).toEqual(["Observed", "Research Stage", "Prototype", "Hypothesis", "Validation Needed", "Commercial Candidate", "Observed", "Prototype"]));
  it("keeps both protected Drive links and only E1 linked in the vault", () => {
    expect(EVIDENCE.filter((row) => row.href).map((row) => [row.id, row.href])).toEqual([["e1", "https://drive.google.com/file/d/1ZrOK0iEDrS6mYOs-L0ziua8SmTCGuC9I/view"]]);
    expect(RESUME_URL).toBe("https://drive.google.com/file/d/1UoFleF2XfsubLeoGt2Cgby1w9HL4Aw6u/view");
  });
  it("preserves request-only actions for unlinked evidence", () => expect(EVIDENCE.slice(1).map((row) => row.cta.toUpperCase())).toEqual(["REQUEST ACCESS", "REQUEST ACCESS", "REQUEST ACCESS", "REQUEST ACCESS", "REQUEST BRIEF", "REQUEST ACCESS", "REQUEST ACCESS"]));
  it("reports the exact Bay 02 aggregates", () => expect(REPORTED_VALIDATION).toEqual({ overall: 28, active: 3, total: 5, activeAverage: 40 }));
  it("does not promote progress into validation", () => {
    expect(CLAIMS_LEDGER.slice(8, 13).map((row) => row.status)).toEqual(Array(5).fill("Validation Needed"));
    expect(CLAIMS_LEDGER.slice(8, 13).map((row) => row.description)).toEqual(["Active, 45% reported progress — not a validated result.", "Active, 40% reported progress — not a validated result.", "Planned, 15% reported progress — not a validated result.", "Active, 35% reported progress — not a validated result.", "Planned, 5% reported progress — not a validated result."]);
  });
  it("preserves the three remaining manifest review conditions", () => {
    expect(CLAIMS_LEDGER.slice(14).map((row) => row.status)).toEqual(Array(3).fill("Validation Needed"));
    expect(CLAIMS_LEDGER[14].changeCondition).toContain("must not be described as current-domain proof");
    expect(CLAIMS_LEDGER[16].description).toContain("Manifest status: Pending; Used in proposal? Yes if bounded");
  });
  it("contains no prohibited named pilot, reference, customer, or endorser", () => {
    const prohibitedName = ["Steve", "White"].join(" ");
    const prohibitedOrganization = ["BMC", "Stone"].join(" ");
    expect(JSON.stringify(CLAIMS_LEDGER)).not.toContain(prohibitedName);
    expect(JSON.stringify(CLAIMS_LEDGER)).not.toContain(prohibitedOrganization);
  });
  it("combines status, source and case-insensitive search filters", () => {
    expect(filterClaims("Validation Needed", "NSF evidence manifest", "NASA").map((row) => row.title)).toEqual(["NASA IMS benchmark notes"]);
    expect(filterClaims("Observed", "Bay 02 validation", "").map((row) => row.title)).toEqual(["Dataset boundaries (Bay 02)"]);
    expect(filterClaims("All", "All", "no match whatsoever")).toEqual([]);
  });
  it.each([[1440, 900], [390, 844], [2560, 1080]])("provides a visible arrow step for a portrait source at %sx%s", (width, height) => {
    const size = panoramaSize(width, height, 960 / 1070);
    expect(size.width).toBeGreaterThanOrEqual(width * 1.35 - 0.001);
    expect((size.width - width) * PAN_STEP).toBeGreaterThan(24);
    expect(size.height).toBeGreaterThanOrEqual(height);
  });
});
