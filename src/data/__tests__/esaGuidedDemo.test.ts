import { readFileSync } from 'node:fs';
import { describe, it, expect, vi, beforeEach } from 'vitest';

const source = readFileSync('public/apps/esa-guided-demo.js', 'utf8');

function setup() {
  document.body.innerHTML = `<button id="guide-start"></button><section id="esa-guide" hidden><span id="guide-progress"></span><h2 id="guide-title" tabindex="-1"></h2><p id="guide-narrative"></p><button id="guide-back"></button><button id="guide-next"></button><button id="guide-dismiss"></button></section><select id="sig-type"><option value="current">Current</option><option value="vibration">Vibration</option></select><select id="fault-scenario"><option value="none">None</option><option value="bearing_outer">Outer race</option></select>`;
  const state = { signal: new Float64Array([9]), activeAsset: 2, analyzed: false };
  const run = vi.fn(async () => { state.signal = new Float64Array([1, 2, 3]); state.analyzed = true; });
  const switchTab = vi.fn();
  const api = new Function('S', 'runAnalysis', 'switchTab', `${source}\nreturn {startEsaGuide, moveEsaGuide, dismissEsaGuide};`)(state, run, switchTab);
  return { api, state, run, switchTab };
}

beforeEach(() => { Element.prototype.scrollIntoView = vi.fn(); });

describe('ESA guided sample workflow', () => {
  it('loads a synthetic current sample through the existing analysis function', async () => {
    const { api, state, run } = setup();
    await api.startEsaGuide();
    expect(run).toHaveBeenCalledOnce();
    expect((document.getElementById('sig-type') as HTMLSelectElement).value).toBe('current');
    expect((document.getElementById('fault-scenario') as HTMLSelectElement).value).toBe('bearing_outer');
    expect(state.signal).toEqual(new Float64Array([1, 2, 3]));
    expect(state.activeAsset).toBeNull();
    expect(state.analyzed).toBe(true);
  });

  it('advances and goes back through spectrum, classifiers, and report without rerunning analysis', async () => {
    const { api, run, switchTab } = setup();
    await api.startEsaGuide();
    api.moveEsaGuide(-1);
    api.moveEsaGuide(1);
    api.moveEsaGuide(1);
    expect(switchTab).toHaveBeenLastCalledWith('classifiers');
    api.moveEsaGuide(-1);
    expect(switchTab).toHaveBeenLastCalledWith('spectrum');
    api.moveEsaGuide(1);
    api.moveEsaGuide(1);
    expect(switchTab).toHaveBeenLastCalledWith('report');
    expect(run).toHaveBeenCalledOnce();
  });

  it('dismisses or finishes without discarding the sample and allows restarting', async () => {
    const { api, state, switchTab } = setup();
    await api.startEsaGuide();
    const signal = state.signal;
    api.dismissEsaGuide();
    expect(state.signal).toBe(signal);
    await api.startEsaGuide();
    expect(switchTab).toHaveBeenLastCalledWith('spectrum');
    api.moveEsaGuide(1); api.moveEsaGuide(1); api.moveEsaGuide(1); api.moveEsaGuide(1);
    expect(state.analyzed).toBe(true);
    expect(state.signal?.length).toBe(3);
  });
});