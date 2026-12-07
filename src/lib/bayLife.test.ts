import { describe, expect, it } from 'vitest';
import { bayPhase, isCardinalsHomeGame, isGoldenMinute, isJuly4, isRaceDay, moonPhase, resolveBayScene, seasonFor, stepLateWorker, LATE_WORKER_CHECK_MS } from './bayLife';
import { parseStLouisWeather } from '@/services/stLouisWeather';

const weather = parseStLouisWeather({ current: { temperature_2m: 44, weather_code: 61, wind_speed_10m: 10, wind_direction_10m: 270, time: '2026-12-06T12:00' }, daily: { sunrise: ['2026-12-06T07:04'], sunset: ['2026-12-06T16:39'] } });

describe('bay living layer logic', () => {
  it('grades phases from the real sunrise/sunset', () => {
    expect(bayPhase(300, 424, 999)).toBe('night');
    expect(bayPhase(430, 424, 999)).toBe('dawn');
    expect(bayPhase(700, 424, 999)).toBe('day');
    expect(bayPhase(950, 424, 999)).toBe('golden');
    expect(bayPhase(1000, 424, 999)).toBe('dusk');
  });
  it('flags the golden minute only at actual sunrise/sunset', () => {
    expect(isGoldenMinute(999, 424, 999)).toBe(true);
    expect(isGoldenMinute(990, 424, 999)).toBe(false);
  });
  it('follows the St. Louis season and lunar cycle', () => {
    expect(seasonFor(12)).toBe('winter'); expect(seasonFor(10)).toBe('fall'); expect(seasonFor(7)).toBe('summer'); expect(seasonFor(4)).toBe('spring');
    expect(moonPhase(new Date('2000-01-06T18:14:00Z'))).toBeCloseTo(0, 3);
    expect(moonPhase(new Date('2000-01-21T04:40:00Z'))).toBeCloseTo(0.49, 1);
  });
  it('fireworks only on July 4th; schedules default to quiet', () => {
    expect(isJuly4(7, 4)).toBe(true); expect(isJuly4(7, 5)).toBe(false);
    expect(isCardinalsHomeGame('2026-07-04')).toBe(false); expect(isRaceDay('2026-06-20')).toBe(false);
    expect(isRaceDay('2026-06-20', ['2026-06-20'])).toBe(true);
  });
  it('uses live weather and lets ?weather= override only that view', () => {
    const noon = new Date('2026-12-06T18:00:00Z');
    expect(resolveBayScene(weather, noon, '')).toMatchObject({ phase: 'day', effect: 'rain', season: 'winter' });
    expect(resolveBayScene(weather, noon, '?weather=clear-night')).toMatchObject({ phase: 'night', effect: 'clear' });
    expect(resolveBayScene(weather, noon, '?weather=golden')).toMatchObject({ phase: 'golden' });
    expect(resolveBayScene(null, noon, '?weather=fog')?.effect).toBe('fog');
    expect(resolveBayScene(null, noon, '')).toBeNull();
  });
  it('late worker is rare, random, one bay at a time, nights only', () => {
    const idle = { bay: null, until: 0, nextCheck: 0 };
    expect(stepLateWorker(idle, 1000, false, () => 0).bay).toBeNull();
    expect(stepLateWorker(idle, 1000, true, () => 0.9).bay).toBeNull();
    const on = stepLateWorker(idle, 1000, true, () => 0.05);
    expect(on.bay).toBe('mission');
    expect(stepLateWorker(on, on.until + 1, true, () => 0).bay).toBeNull();
    expect(stepLateWorker(on, on.until + 1, true, () => 0).nextCheck).toBe(on.until + 1 + LATE_WORKER_CHECK_MS);
  });
});
