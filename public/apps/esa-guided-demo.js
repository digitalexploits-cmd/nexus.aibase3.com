'use strict';

// Guidance only: use the workbench's existing sample generator and analysis.
const ESA_GUIDE_STEPS = [
  { title: 'Read the raw current signal', tab: 'spectrum', text: 'The sample is a synthetic motor-current signal with an injected outer-race scenario, not a customer measurement. Look at the Phase A waveform before interpreting the result.' },
  { title: 'Inspect the spectrum', tab: 'spectrum', text: 'Compare the current spectrum with the waveform. Sideband energy is a candidate signature in this simulated signal, not proof of a fault in a real motor.' },
  { title: 'Review the finding', tab: 'classifiers', text: 'Read the fault-classifier results and their displayed labels. These are outputs from the sample analysis; they do not establish field validation or certainty.' },
  { title: 'Read the report in context', tab: 'report', text: 'Review the generated finding and suggested action alongside the signal. This report is a synthetic worked example, not a client engagement or a verified maintenance diagnosis.' },
];
let esaGuideStep = 0;
let esaGuideLoading = false;

function renderEsaGuide() {
  const step = ESA_GUIDE_STEPS[esaGuideStep];
  document.getElementById('guide-progress').textContent = `Step ${esaGuideStep + 1} of ${ESA_GUIDE_STEPS.length} · About 60 seconds`;
  document.getElementById('guide-title').textContent = `${esaGuideStep + 1}. ${step.title}`;
  document.getElementById('guide-narrative').textContent = step.text;
  document.getElementById('guide-back').disabled = esaGuideStep === 0;
  document.getElementById('guide-next').textContent = esaGuideStep === ESA_GUIDE_STEPS.length - 1 ? 'Finish' : 'Next →';
  switchTab(step.tab);
}

async function startEsaGuide() {
  if (esaGuideLoading) return;
  esaGuideLoading = true;
  const start = document.getElementById('guide-start');
  start.disabled = true;
  start.textContent = 'Loading sample…';
  try {
    // Explicit opt-in replaces an uploaded signal only when this button is used.
    S.signal = null;
    S.activeAsset = null;
    document.getElementById('sig-type').value = 'current';
    document.getElementById('fault-scenario').value = 'bearing_outer';
    await runAnalysis();
    esaGuideStep = 0;
    document.getElementById('esa-guide').hidden = false;
    renderEsaGuide();
    document.getElementById('esa-guide').scrollIntoView({ block: 'start' });
    document.getElementById('guide-title').focus({ preventScroll: true });
  } finally {
    esaGuideLoading = false;
    start.disabled = false;
    start.textContent = 'Start guided demo';
  }
}

function moveEsaGuide(delta) {
  if (delta > 0 && esaGuideStep === ESA_GUIDE_STEPS.length - 1) {
    dismissEsaGuide();
    return;
  }
  esaGuideStep = Math.max(0, Math.min(ESA_GUIDE_STEPS.length - 1, esaGuideStep + delta));
  renderEsaGuide();
}

function dismissEsaGuide() {
  document.getElementById('esa-guide').hidden = true;
  // Keep the loaded signal and findings available after dismissal.
}

document.addEventListener('DOMContentLoaded', () => {
  document.getElementById('guide-start').addEventListener('click', startEsaGuide);
  document.getElementById('guide-back').addEventListener('click', () => moveEsaGuide(-1));
  document.getElementById('guide-next').addEventListener('click', () => moveEsaGuide(1));
  document.getElementById('guide-dismiss').addEventListener('click', dismissEsaGuide);
});