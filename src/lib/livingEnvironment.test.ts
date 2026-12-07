import { describe, expect, it } from 'vitest';
import { applyWeatherPreview, forcedWeatherPreview, isNightPreview, livingParticleLimit, livingState, parseWeatherPreview, usesNightGrading } from './livingEnvironment';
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
  it('forces clear-day and clear-night against the live solar phase', () => {
    const liveNight = livingState(weather, new Date('2026-12-07T03:45:00Z'));
    const liveDay = livingState(weather, new Date('2026-12-06T18:00:00Z'));

    expect(liveNight?.phase).toBe('night');
    expect(applyWeatherPreview(liveNight, '?weather=clear-day')).toEqual({ phase: 'midday', effect: 'clear', lightsOn: false });
    expect(applyWeatherPreview(liveDay, '?weather=clear-day')).toEqual({ phase: 'midday', effect: 'clear', lightsOn: false });
    expect(liveDay?.phase).toBe('midday');
    expect(applyWeatherPreview(liveDay, '?weather=clear-night')).toEqual({ phase: 'night', effect: 'clear', lightsOn: true });
    expect(applyWeatherPreview(liveNight, '?weather=clear-night')).toEqual({ phase: 'night', effect: 'clear', lightsOn: true });
  });
  it.each(['rain', 'snow', 'storm', 'fog', 'clouds'])('keeps live solar timing for the %s condition-only preview', (value) => {
    const liveNight = livingState(weather, new Date('2026-12-07T03:45:00Z'));
    const liveDay = livingState(weather, new Date('2026-12-06T18:00:00Z'));

    expect(applyWeatherPreview(liveNight, `?weather=${value}`)).toEqual({ ...liveNight, effect: value });
    expect(applyWeatherPreview(liveDay, `?weather=${value}`)).toEqual({ ...liveDay, effect: value });
  });
  it('leaves visitors without a valid preview override on live weather', () => {
    const live = livingState(weather, new Date('2026-12-07T03:45:00Z'));
    expect(applyWeatherPreview(live, '?weather=unknown')).toBe(live);
    expect(applyWeatherPreview(live, '')).toBe(live);
    expect(applyWeatherPreview(null, '?weather=rain')).toBeNull();
  });
  it('renders clear-day and clear-night previews without live weather data', () => {
    expect(forcedWeatherPreview('?weather=clear-night')).toEqual({ phase: 'night', effect: 'clear', lightsOn: true });
    expect(forcedWeatherPreview('?weather=clear-day')).toEqual({ phase: 'midday', effect: 'clear', lightsOn: false });
    expect(forcedWeatherPreview('?weather=rain')).toBeNull();
    expect(forcedWeatherPreview('')).toBeNull();
  });
  it('applies the night preview overlay only for ?weather=clear-night', () => {
    expect(isNightPreview('?weather=clear-night')).toBe(true);
    expect(isNightPreview('?weather=clear-day')).toBe(false);
    expect(isNightPreview('?weather=storm')).toBe(false);
    expect(isNightPreview('')).toBe(false);
  });
  it('applies night grading automatically to live clear nights, not days or other weather', () => {
    expect(usesNightGrading({ phase: 'night', effect: 'clear' })).toBe(true);
    expect(usesNightGrading({ phase: 'midday', effect: 'clear' })).toBe(false);
    expect(usesNightGrading({ phase: 'night', effect: 'rain' })).toBe(false);
    expect(usesNightGrading(null)).toBe(false);
  });
});
