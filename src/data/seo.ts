export const SITE_URL = "https://nexus.aibase3.com";
export const SHARE_IMAGE = "https://nexus.aibase3.com/__l5e/assets-v1/21e00cb8-e589-4642-ab98-02fea9ee7b63/rotunda-hero.png";

export const ROUTE_SEO: Record<string, { title: string; description: string }> = {
  "/": {
    title: "Nexus | AI Base³ Solutions",
    description: "Explore AI Base³ Solutions and Nexus: deterministic electrical signature analysis for industrial motors, technical research, and evidence-labelled claims.",
  },
  "/founder": {
    title: "The Founder",
    description: "Meet Anthony McGee, AI Solutions Architect and founder of AI Base³ Solutions LLC in St. Louis, MO, with 27,000+ verified industrial field hours and 50 professional certifications.",
  },
  "/observability-demo": {
    title: "Observability Demo | Nexus",
    description: "Explore the Nexus observability dashboard with mock equipment telemetry, spectrum views, and sample health indicators. This is a demonstration, not live validation.",
  },
  "/apps/esa-dashboard.html": {
    title: "ESA Dashboard — Sample Scenario | AI Base³ Solutions",
    description: "Explore a sample electrical signature analysis dashboard with scenario data, motor status views, and analysis displays. Sample results are not measured validation.",
  },
  "/apps/esa-engine.html": {
    title: "ESA Engine | AI Base³ Solutions",
    description: "Explore the electrical signature analysis workbench and guided synthetic-signal demo, from raw signal through spectrum and contextual findings.",
  },
  "/apps/motor-intelligence-report.html": {
    title: "Motor Intelligence Report | AI Base³ Solutions",
    description: "View the Motor Intelligence Report interface for electrical signature analysis, motor condition findings, and contextual reporting.",
  },
  "/apps/research-horizon.html": {
    title: "Research Horizon | AI Base³ Solutions",
    description: "Read SINE~WaiV research hypotheses and questions for independent experimental validation. These concepts are not established scientific findings.",
  },
  "/apps/sentry.html": {
    title: "SENTRY Terminal | AI Base³ Solutions",
    description: "Explore the SENTRY experimental terminal for magnetic and acoustic signal displays using available device sensors. Sensor access depends on browser support and permission.",
  },
  "/apps/sinewaiv-demo.html": {
    title: "SINE~WaiV Interactive Demo | AI Base³ Solutions",
    description: "Explore the SINE~WaiV motor signal demonstration and scenario-based value calculator. Demonstration outputs are illustrative, not measured validation.",
  },
  "/apps/value-presentation.html": {
    title: "SINE~WaiV Value Presentation | AI Base³ Solutions",
    description: "Explore the SINE~WaiV architecture presentation and interactive value scenarios. Scenario estimates are illustrative, not verified commercial outcomes.",
  },
};

export function canonicalForPath(path: string) {
  return `${SITE_URL}${path}`;
}