import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import {
  OFFICIAL_CERTIFICATIONS,
  VERIFIED_CERTIFICATION_COUNT,
} from "../officialCertifications";
import { BAY_CONTENT } from "../bayCategories";
import { ROUTE_SEO } from "../seo";
import { OfficialCertificationsGallery } from "@/components/nexus/OfficialCertificationsGallery";

afterEach(cleanup);

const credentialsBlurb = BAY_CONTENT.mission.categories.find(
  (c) => c.id === "credentials",
)?.blurb ?? "";

describe("displayed certification total", () => {
  it("is the owner-verified total of 50", () => {
    expect(VERIFIED_CERTIFICATION_COUNT).toBe(50);
  });

  it("is the figure on the Bay 01 credentials card", () => {
    expect(credentialsBlurb).toContain("50 verified certificates on file");
    expect(credentialsBlurb).not.toContain("38");
  });

  it("is the figure in the certifications gallery header", () => {
    render(<OfficialCertificationsGallery />);
    expect(screen.getByText("50 CERTIFICATES ON FILE")).toBeTruthy();
    expect(screen.queryByText("38 CERTIFICATES ON FILE")).toBeNull();
  });

  it("leaves the source certificate list untouched at 38 files", () => {
    expect(OFFICIAL_CERTIFICATIONS).toHaveLength(38);
  });

  it("is the figure used in founder SEO copy", () => {
    expect(ROUTE_SEO["/founder"].description).toContain("50 professional certifications");
    expect(ROUTE_SEO["/founder"].description).not.toContain("38");
  });
});
