import type { BarItem } from "@/components/nexus/AnimatedBarGraph";

export const VALIDATION_BARS: BarItem[] = [
  { label: "Current-Domain Signal Validation", value: 45, status: "Active", detail: "Demonstrate that fault-relevant mechanical information can be extracted from motor current data. Needs: clear dataset references, baseline comparison, statistical analysis, reproducible processing notes." },
  { label: "Baseline Comparison", value: 40, status: "Active", detail: "Compare SINE~WaiV against conventional fixed-window spectral methods. Needs: defined baseline, equal observation conditions, reproducible metrics, documented analysis protocol." },
  { label: "VFD Robustness", value: 15, status: "Planned", detail: "Evaluate performance under VFD-related noise, switching artifacts, and industrial electrical interference. Needs: controlled artifact injection, stress testing, degradation measurements." },
  { label: "Statistical Separation", value: 35, status: "Active", detail: "Quantify whether SINE~WaiV produces meaningful separation between fault-relevant and baseline/noise conditions. Needs: SNR, distributional tests, confidence intervals, repeatability checks." },
  { label: "Edge Feasibility", value: 5, status: "Planned", detail: "Evaluate whether the architecture can run within practical edge-compute constraints. Needs: compute benchmark, memory estimate, power estimate, hardware target definition." },
];
const active = VALIDATION_BARS.filter((bar) => bar.status === "Active");
export const REPORTED_VALIDATION = {
  overall: VALIDATION_BARS.reduce((sum, bar) => sum + bar.value, 0) / VALIDATION_BARS.length,
  active: active.length,
  total: VALIDATION_BARS.length,
  activeAverage: active.reduce((sum, bar) => sum + bar.value, 0) / active.length,
};
