import { describe, expect, it } from 'vitest';
import { applyWeatherPreview, livingParticleLimit, livingState, parseWeatherPreview } from './livingEnvironment';
import { parseStLouisWeather } from '@/services/stLouisWeather';

const weather = parseStLouisWeather({ current: { temperature_2m: 44.6, weather_code: 3, wind_speed_10m: 13.7, time: '2026-12-06T21:30' }, daily: { sunrise: ['2026-12-06T07:04'], sunset: ['2026-12-06T16:39'] } });
describe('weather-driven living scenes', () => {
  it('uses the Dec 6 evening clock and actual sunset for night, overcast, and lights on', () => {
    expect(livingState(weather, new Date('2026-12-07T03:45:00Z'))).toEqual({ phase: 'night', effect: 'clouds', lightsOn: true });
  });
  it('switches lights off at sunrise and on during dusk using fetched solar times', () => {
    expect(livingState(weather, new Date('2026-12-06T13:04:00Z'))).toMatchObject({ phase: 'dawn', lightsOn: false });
    expect(livingState(weather, new Date('2026-12-06T22:00:00Z'))).toMatchObject({ phase: 'dusk', lightsOn: true });
    expect(livingState(weather, new Date('2026-12-06T18:00:00Z'))).toMatchObject({ phase: 'midday', lightsOn: false });
  });
  it.each([[0, 'clear'], [61, 'rain'], [95, 'storm'], [71, 'snow'], [45, 'fog']])('maps code %i to %s without claiming real-time weather', (code, effect) => {
    expect(livingState({ ...weather, weatherCode: Number(code) }, new Date('2026-12-07T03:45:00Z'))?.effect).toBe(effect);
  });
  it('caps mobile particles below desktop', () => {
    expect(livingParticleLimit(390)).toBe(28);
    expect(livingParticleLimit(1068)).toBe(70);
  });
  it.each([
    ['rain', { effect: 'rain' }],
    ['snow', { effect: 'snow' }],
    ['storm', { effect: 'storm' }],
    ['fog', { effect: 'fog' }],
    ['clouds', { effect: 'clouds' }],
    ['clear-day', { effect: 'clear', phase: 'midday' }],
    ['clear', { effect: 'clear', phase: 'midday' }],
    ['clear-night', { effect: 'clear', phase: 'night' }],
  ])('maps the weather preview %s without changing live weather data', (value, expected) => {
    expect(parseWeatherPreview(`?weather=${value}`)).toEqual(expected);
  });
  it('preserves live solar timing for condition-only previews and ignores unknown values', () => {
    const live = livingState(weather, new Date('2026-12-07T03:45:00Z'));
    expect(applyWeatherPreview(live, '?weather=rain')).toEqual({ ...live, effect: 'rain' });
    expect(applyWeatherPreview(live, '?weather=clear-night')).toEqual({ phase: 'night', effect: 'clear', lightsOn: true });
    expect(applyWeatherPreview(live, '?weather=unknown')).toBe(live);
    expect(applyWeatherPreview(live, '')).toBe(live);
    expect(applyWeatherPreview(null, '?weather=rain')).toBeNull();
  });
});