import { afterEach, describe, expect, it, vi } from 'vitest';
import { getStLouisWeather, parseStLouisWeather, refreshStLouisWeather, stLouisTime, WEATHER_REFRESH_MS, WEATHER_URL, weatherCondition } from '../stLouisWeather';

const response = { current: { temperature_2m: 44.6, weather_code: 3, wind_speed_10m: 13.7, time: '2026-12-06T21:30' }, daily: { sunrise: ['2026-12-06T07:04'], sunset: ['2026-12-06T16:39'] } };
afterEach(() => vi.unstubAllGlobals());
describe('live St. Louis weather', () => {
  it('uses the requested coordinates and units with a 20-minute refresh', () => {
    const url = new URL(WEATHER_URL);
    expect(url.searchParams.get('latitude')).toBe('38.627');
    expect(url.searchParams.get('longitude')).toBe('-90.199');
    expect(url.searchParams.get('timezone')).toBe('America/Chicago');
    expect(url.searchParams.get('temperature_unit')).toBe('fahrenheit');
    expect(url.searchParams.get('wind_speed_unit')).toBe('mph');
    expect(WEATHER_REFRESH_MS).toBe(1200000);
  });
  it('exposes actual temperature, wind, and sunrise/sunset without replacing values', () => {
    expect(parseStLouisWeather(response)).toMatchObject({ temperatureF: 44.6, windMph: 13.7, condition: 'Overcast', sunrise: '2026-12-06T07:04', sunset: '2026-12-06T16:39' });
    expect(weatherCondition(0)).toBe('Clear');
    expect(weatherCondition(95)).toBe('Thunderstorm');
    expect(() => parseStLouisWeather({})).toThrow();
  });
  it('formats St. Louis local time through daylight saving changes', () => {
    expect(stLouisTime(new Date('2026-12-07T03:35:00Z'))).toBe('09:35:00 PM');
    expect(stLouisTime(new Date('2026-07-07T03:35:00Z'))).toBe('10:35:00 PM');
  });
  it('clears weather after a failed request so the widget can hide', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({ ok: true, json: async () => response }));
    await refreshStLouisWeather(); expect(getStLouisWeather()?.temperatureF).toBe(44.6);
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new Error('offline')));
    await refreshStLouisWeather(); expect(getStLouisWeather()).toBeNull();
  });
});