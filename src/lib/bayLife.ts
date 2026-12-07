import type { LivingEffect } from '@/lib/livingEnvironment';
import { parseWeatherPreview } from '@/lib/livingEnvironment';
import type { StLouisWeather } from '@/services/stLouisWeather';
import { CARDINALS_HOME_GAMES, WWTR_RACE_DAYS } from '@/data/stLouisSchedules';

export type BayKey = 'mission' | 'technical' | 'capability' | 'operations';
export type BayPhase = 'dawn' | 'day' | 'golden' | 'dusk' | 'night';
export type Season = 'spring' | 'summer' | 'fall' | 'winter';

/** St. Louis local calendar/clock parts. */
export function chicagoParts(date: Date) {
  const parts = new Intl.DateTimeFormat('en-US', { timeZone: 'America/Chicago', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23' }).formatToParts(date);
  const get = (t: string) => Number(parts.find(p => p.type === t)?.value);
  const y = get('year'), mo = get('month'), d = get('day');
  return { y, mo, d, minutes: get('hour') * 60 + get('minute') + get('second') / 60, iso: `${y}-${String(mo).padStart(2, '0')}-${String(d).padStart(2, '0')}` };
}

const solar = (iso: string) => { const t = iso?.split('T')[1]; if (!t) return NaN; const [h, m] = t.split(':').map(Number); return h * 60 + m; };

export function bayPhase(minutes: number, sunrise: number, sunset: number): BayPhase {
  if (minutes < sunrise - 30 || minutes >= sunset + 30) return 'night';
  if (minutes < sunrise + 45) return 'dawn';
  if (minutes >= sunset - 15) return 'dusk';
  if (minutes >= sunset - 75) return 'golden';
  return 'day';
}

/** 0 at sunrise, 1 at sunset (clamped); drives sun-glitter and mullion shadows. */
export const sunProgress = (minutes: number, sunrise: number, sunset: number) => Math.min(1, Math.max(0, (minutes - sunrise) / (sunset - sunrise)));

/** True within one minute of the actual sunrise or sunset. */
export const isGoldenMinute = (minutes: number, sunrise: number, sunset: number) => Math.abs(minutes - sunrise) <= 1 || Math.abs(minutes - sunset) <= 1;

export function seasonFor(month: number): Season {
  if (month === 12 || month <= 2) return 'winter';
  if (month <= 5) return 'spring';
  if (month <= 9) return 'summer';
  return 'fall';
}

/** Lunar phase 0..1 (0 = new, 0.5 = full), from the mean synodic month. */
export function moonPhase(date: Date) {
  const days = (date.getTime() - Date.UTC(2000, 0, 6, 18, 14)) / 86400000;
  const p = (days / 29.530588853) % 1;
  return p < 0 ? p + 1 : p;
}

export const isJuly4 = (mo: number, d: number) => mo === 7 && d === 4;
export const isCardinalsHomeGame = (iso: string, list: readonly string[] = CARDINALS_HOME_GAMES) => list.includes(iso);
export const isRaceDay = (iso: string, list: readonly string[] = WWTR_RACE_DAYS) => list.includes(iso);

/** Late-worker: rare, random, one bay at a time, never scheduled. */
export type LateWorker = { bay: BayKey | null; until: number; nextCheck: number };
export const LATE_WORKER_CHECK_MS = 15 * 60 * 1000;
export const LATE_WORKER_CHANCE = 0.12;
const BAYS: BayKey[] = ['mission', 'technical', 'capability', 'operations'];
export function stepLateWorker(s: LateWorker, now: number, night: boolean, rand: () => number = Math.random): LateWorker {
  if (s.bay && now < s.until && night) return s;
  if (s.bay) s = { bay: null, until: 0, nextCheck: now + LATE_WORKER_CHECK_MS };
  if (!night || now < s.nextCheck) return s;
  if (rand() < LATE_WORKER_CHANCE) {
    return { bay: BAYS[Math.floor(rand() * BAYS.length) % BAYS.length], until: now + (8 + rand() * 14) * 60000, nextCheck: 0 };
  }
  return { bay: null, until: 0, nextCheck: now + LATE_WORKER_CHECK_MS };
}
let lateWorker: LateWorker = { bay: null, until: 0, nextCheck: Date.now() + 60000 };
export function currentLateWorker(now: number, night: boolean) { lateWorker = stepLateWorker(lateWorker, now, night); return lateWorker.bay; }

export type BayScene = {
  phase: BayPhase; effect: LivingEffect; season: Season; sun: number; goldenMinute: boolean;
  moon: number; july4: boolean; gameDay: boolean; raceDay: boolean; windMph: number; windToward: number;
  clock: string; morning: boolean;
};

/**
 * Resolve the bay scene from the shared St. Louis clock + live weather.
 * ?weather= previews override only this view; without live weather and no preview, returns null (no fabricated sky).
 */
export function resolveBayScene(weather: StLouisWeather | null, date: Date, search: string): BayScene | null {
  const preview = parseWeatherPreview(search);
  if (!weather && !preview) return null;
  const c = chicagoParts(date);
  const sr = weather ? solar(weather.sunrise) : 420, ss = weather ? solar(weather.sunset) : 1020;
  if (!Number.isFinite(sr) || !Number.isFinite(ss)) return null;
  let phase = bayPhase(c.minutes, sr, ss);
  const p = preview?.phase;
  if (p) phase = p === 'midday' ? 'day' : p;
  const code = weather?.weatherCode ?? 0;
  const live: LivingEffect = [95, 96, 99].includes(code) ? 'storm' : [71, 73, 75, 77, 85, 86].includes(code) ? 'snow' : [45, 48].includes(code) ? 'fog' : [51, 53, 55, 56, 57, 61, 63, 65, 66, 67, 80, 81, 82].includes(code) ? 'rain' : code >= 2 && code <= 3 ? 'clouds' : 'clear';
  const forcedSun = p === 'dawn' ? 0.03 : p === 'golden' ? 0.93 : p === 'dusk' ? 0.99 : p === 'midday' ? 0.5 : null;
  const from = weather?.windDirection ?? 270;
  return {
    phase, effect: preview?.effect ?? live, season: seasonFor(c.mo), sun: forcedSun ?? sunProgress(c.minutes, sr, ss),
    goldenMinute: !p && isGoldenMinute(c.minutes, sr, ss), moon: moonPhase(date), july4: isJuly4(c.mo, c.d),
    gameDay: isCardinalsHomeGame(c.iso), raceDay: isRaceDay(c.iso), windMph: weather?.windMph ?? 6,
    // Screen-space drift: wind from the west (270°) pushes things to the right.
    windToward: Math.sin(((from + 180) % 360) * Math.PI / 180) >= 0 ? 1 : -1,
    clock: `${String(Math.floor(c.minutes / 60) % 12 || 12)}:${String(Math.floor(c.minutes % 60)).padStart(2, '0')}`,
    morning: c.minutes >= 360 && c.minutes < 660,
  };
}

/** Mobile caps for moving elements. */
export const bayElementLimit = (width: number) => width <= 640 ? 0.5 : 1;
