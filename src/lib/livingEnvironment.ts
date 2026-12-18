import type { StLouisWeather } from '@/services/stLouisWeather';

export type LivingPhase = 'dawn' | 'midday' | 'dusk' | 'night';
export type LivingEffect = 'clear' | 'clouds' | 'rain' | 'storm' | 'snow' | 'fog';
/** Minutes after midnight on the St. Louis (Central Time) clock, with seconds as a fraction. */
export function chicagoMinutes(date: Date) {
  const parts = new Intl.DateTimeFormat('en-US', { timeZone: 'America/Chicago', hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23' }).formatToParts(date);
  const n = (type: string) => Number(parts.find(p => p.type === type)?.value);
  return n('hour') * 60 + n('minute') + n('second') / 60;
}
export const solarMinutes = (iso: string) => { const time = iso.split('T')[1]; if (!time) return NaN; const [h, m] = time.split(':').map(Number); return h * 60 + m; };
/** minutesOverride previews a clock time (see parseTimePreview); the live clock is used otherwise. */
export function livingState(weather: StLouisWeather, date: Date, minutesOverride?: number | null) {
  const minutes = minutesOverride ?? Math.floor(chicagoMinutes(date));
  const sunrise = solarMinutes(weather.sunrise), sunset = solarMinutes(weather.sunset);
  if (!Number.isFinite(sunrise) || !Number.isFinite(sunset)) return null;
  const phase: LivingPhase = minutes < sunrise || minutes >= sunset ? 'night' : minutes < sunrise + 45 ? 'dawn' : minutes >= sunset - 45 ? 'dusk' : 'midday';
  const code = weather.weatherCode;
  const effect: LivingEffect = [95, 96, 99].includes(code) ? 'storm' : [71, 73, 75, 77, 85, 86].includes(code) ? 'snow' : [45, 48].includes(code) ? 'fog' : [51, 53, 55, 56, 57, 61, 63, 65, 66, 67, 80, 81, 82].includes(code) ? 'rain' : code >= 2 && code <= 3 ? 'clouds' : 'clear';
  return { phase, effect, lightsOn: phase === 'night' || phase === 'dusk' };
}

export type PreviewPhase = 'midday' | 'night' | 'dawn' | 'dusk' | 'golden';
type WeatherPreview = { effect: LivingEffect; phase?: PreviewPhase };
const toLiving = (p: PreviewPhase): LivingPhase => p === 'golden' ? 'dusk' : p;

export function parseWeatherPreview(search: string): WeatherPreview | null {
  const value = new URLSearchParams(search).get('weather')?.toLowerCase();
  switch (value) {
    case 'rain': return { effect: 'rain' };
    case 'snow': return { effect: 'snow' };
    case 'storm': return { effect: 'storm' };
    case 'fog': return { effect: 'fog' };
    case 'clouds': return { effect: 'clouds' };
    case 'clear':
    case 'clear-day': return { effect: 'clear', phase: 'midday' };
    case 'clear-night': return { effect: 'clear', phase: 'night' };
    case 'dawn': return { effect: 'clear', phase: 'dawn' };
    case 'dusk': return { effect: 'clear', phase: 'dusk' };
    case 'golden': return { effect: 'clear', phase: 'golden' };
    default: return null;
  }
}

export function applyWeatherPreview(state: ReturnType<typeof livingState>, search: string) {
  if (!state) return null;
  const preview = parseWeatherPreview(search);
  if (!preview) return state;
  const phase = preview.phase ? toLiving(preview.phase) : state.phase;
  return { phase, effect: preview.effect, lightsOn: phase === 'night' || phase === 'dusk' };
}

/** Forced-phase previews (clear-day / clear-night) render without waiting for live weather data. */
export function forcedWeatherPreview(search: string) {
  const preview = parseWeatherPreview(search);
  if (!preview?.phase) return null;
  const phase = toLiving(preview.phase);
  return { phase, effect: preview.effect, lightsOn: phase === 'night' };
}

export const isNightPreview = (search: string) => parseWeatherPreview(search)?.phase === 'night';

export const livingParticleLimit = (width: number) => width <= 640 ? 28 : 70;

/** Night + clear sky gets the full night grading, whether live or forced via ?weather=clear-night. */
export const usesNightGrading = (state: { phase: LivingPhase; effect: LivingEffect } | null) => state?.phase === 'night' && state.effect === 'clear';
