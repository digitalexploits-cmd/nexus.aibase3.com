import { describe, expect, it } from 'vitest';
import { cityLightAlpha, cityLightLevels, exteriorNight, parseTimePreview } from './cityLights';
import { ROTUNDA_CITY_LIGHTS } from '@/data/rotundaCityLights';

const sunrise = 7 * 60 + 4, sunset = 16 * 60 + 39;
const windows = ROTUNDA_CITY_LIGHTS.filter(l => l[2] === 0);
const litShare = (minutes: number) => { const lv = cityLightLevels(minutes, sunrise, sunset); return windows.filter(l => cityLightAlpha(l[3], l[4], lv) > .5).length / windows.length; };
const at = (h: number, m = 0) => h * 60 + m;

describe('rotunda city-light cycle', () => {
  it('shows no artificial lights and no night grade in daytime', () => {
    for (const t of [at(9), at(12), at(15)]) { expect(litShare(t)).toBe(0); expect(cityLightLevels(t, sunrise, sunset).street).toBe(0); expect(exteriorNight(t, sunrise, sunset)).toBe(0); }
  });
  it('switches windows on progressively across dusk, not all at once', () => {
    const shares = [-20, -5, 10, 25, 40].map(d => litShare(sunset + d));
    for (let i = 1; i < shares.length; i++) expect(shares[i]).toBeGreaterThan(shares[i - 1]);
    expect(shares[1]).toBeLessThan(.5);
    expect(shares[4]).toBe(1);
  });
  it('keeps the full night city until midnight', () => {
    expect(litShare(at(20))).toBe(1);
    expect(litShare(at(23, 59))).toBe(1);
    expect(cityLightLevels(at(22), sunrise, sunset)).toMatchObject({ street: 1, stadium: 1 });
  });
  it('winds down between midnight and 1 AM to scattered holdouts with dimmed streetlights', () => {
    const half = litShare(at(0, 30));
    expect(half).toBeGreaterThan(.3); expect(half).toBeLessThan(.8);
    const deep = litShare(at(3));
    expect(deep).toBeGreaterThan(.02); expect(deep).toBeLessThan(.15);
    expect(litShare(at(1, 5))).toBeCloseTo(deep, 5);
    expect(cityLightLevels(at(3), sunrise, sunset)).toMatchObject({ street: .5, stadium: 0 });
    expect(exteriorNight(at(3), sunrise, sunset)).toBe(1);
  });
  it('fades the remaining lights out at dawn', () => {
    expect(litShare(sunrise + 20)).toBe(0);
    expect(cityLightLevels(sunrise + 20, sunrise, sunset).street).toBe(0);
    expect(exteriorNight(sunrise + 31, sunrise, sunset)).toBe(0);
  });
  it('never jumps: overall brightness moves under 6% a minute and no single light switches instantly, including across midnight', () => {
    const frame = (t: number) => { const lv = cityLightLevels(t, sunrise, sunset); const a = windows.map(l => cityLightAlpha(l[3], l[4], lv)); return { a, mean: a.reduce((x, y) => x + y, 0) / a.length, street: lv.street * Math.min(1, lv.build * 1e6, lv.remain * 1e6), night: exteriorNight(t, sunrise, sunset) }; };
    let prev = frame(1439);
    for (let t = 0; t < 1440; t++) {
      const now = frame(t);
      expect(Math.abs(now.mean - prev.mean)).toBeLessThan(.06);
      expect(Math.abs(now.night - prev.night)).toBeLessThan(.04);
      expect(Math.abs(now.street - prev.street)).toBeLessThan(.06);
      expect(Math.max(...now.a.map((v, i) => Math.abs(v - prev.a[i])))).toBeLessThan(.5);
      prev = now;
    }
  });
  it('reads a previewed clock time', () => {
    expect(parseTimePreview('?time=00:30')).toBe(30);
    expect(parseTimePreview('?weather=rain&time=21:05')).toBe(1265);
    expect(parseTimePreview('?time=25:00')).toBeNull();
    expect(parseTimePreview('')).toBeNull();
  });
});
