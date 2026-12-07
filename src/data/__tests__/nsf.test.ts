import { describe, expect, it } from "vitest";
import manifest from "../../../public/evidence/nsf-evidence-manifest.txt?raw";
import { NSF_PITCH_STATUS, NSF_PROPOSAL_SECTIONS, NSF_PROPOSAL_STATS, NSF_WALKTHROUGH_NOTE } from "../nsf";

describe("NSF outcome and walkthrough record", () => {
  it("states the exact submission and declined outcome", () => {
    expect(NSF_PITCH_STATUS).toBe("NSF SBIR Project Pitch #00113162 — submitted June 2, 2026. Outcome: NSF declined to invite a full proposal. A submitted pitch, not a funded award.");
    expect(NSF_WALKTHROUGH_NOTE).toContain(NSF_PITCH_STATUS);
    expect(NSF_WALKTHROUGH_NOTE).toContain("documents the process and what was learned");
  });

  it("contains no open or upcoming deadline", () => {
    const content = [NSF_WALKTHROUGH_NOTE, ...NSF_PROPOSAL_STATS.flatMap((stat) => [stat.label, stat.value]), ...NSF_PROPOSAL_SECTIONS.flatMap((section) => [section.title, section.summary])].join(" ");
    expect(content).not.toContain(["July", "27"].join(" "));
    expect(content).not.toContain(["Jul", "27"].join(" "));
    expect(content).not.toMatch(/\bdeadline\b|\bupcoming\b/i);
    expect(NSF_PROPOSAL_STATS).toContainEqual({ label: "Submitted", value: "June 2, 2026" });
    expect(NSF_PROPOSAL_STATS).toContainEqual({ label: "Outcome", value: "Full proposal not invited" });
  });

  it("removes the prohibited named reference from the evidence register", () => {
    expect(manifest).not.toContain(["Steve", "White"].join(" "));
    expect(manifest).not.toContain(["BMC", "Stone"].join(" "));
  });
});
