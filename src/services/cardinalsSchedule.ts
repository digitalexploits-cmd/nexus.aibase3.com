import { useSyncExternalStore } from 'react';

/**
 * Real St. Louis Cardinals home games at Busch Stadium, from the free public MLB Stats API (no key).
 * The rotunda's stadium lights up around each home game; any failure simply leaves the stadium on the normal city cycle.
 */
export const CARDINALS_TEAM_ID = 138;
export const GAME_LEAD_MINUTES = 60, GAME_TAIL_MINUTES = 60, GAME_ESTIMATED_MINUTES = 210, STADIUM_RAMP_MINUTES = 10;
export const SCHEDULE_REFRESH_MS = 20 * 60 * 1000;
const INACTIVE_STATES = /postponed|cancel|suspended/i;

/** A span when the stadium is live, in minutes on any consistent time axis (epoch minutes for the real feed). */
export type StadiumWindow = { start: number; end: number };

const chicagoDate = (date: Date) => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Chicago' }).format(date);
/** Yesterday through six days ahead on the St. Louis calendar, so a late game still counts after midnight. */
export function cardinalsScheduleUrl(now: Date) {
  const day = 24 * 60 * 60 * 1000;
  return `https://statsapi.mlb.com/api/v1/schedule?sportId=1&teamId=${CARDINALS_TEAM_ID}&startDate=${chicagoDate(new Date(now.getTime() - day))}&endDate=${chicagoDate(new Date(now.getTime() + 6 * day))}`;
}

/**
 * Home games only. Each game day becomes one window from an hour before the earliest first pitch to an hour after the
 * latest game end (doubleheaders merge). The feed has no final time, so a game ends at first pitch + 3.5 hours,
 * extended while the feed still reports it in progress.
 */
export function parseHomeGameWindows(data: unknown, fetchedAtMs: number): StadiumWindow[] {
  const dates = (data as { dates?: unknown })?.dates;
  if (!Array.isArray(dates)) return [];
  const days = new Map<string, StadiumWindow>();
  for (const d of dates) for (const g of Array.isArray(d?.games) ? d.games : []) {
    const home = g?.teams?.home;
    const isHome = home?.team?.id === CARDINALS_TEAM_ID && home?.isHome !== false;
    const first = Date.parse(g?.gameDate);
    if (!isHome || !Number.isFinite(first) || g?.status?.startTimeTBD === true || INACTIVE_STATES.test(String(g?.status?.detailedState ?? ''))) continue;
    let end = first / 60000 + GAME_ESTIMATED_MINUTES;
    if (g?.status?.abstractGameState === 'Live') end = Math.max(end, fetchedAtMs / 60000);
    const key = String(g?.officialDate ?? d?.date ?? first), start = first / 60000 - GAME_LEAD_MINUTES, stop = end + GAME_TAIL_MINUTES;
    const day = days.get(key);
    days.set(key, day ? { start: Math.min(day.start, start), end: Math.max(day.end, stop) } : { start, end: stop });
  }
  return [...days.values()];
}

/** 0 = normal city cycle, 1 = stadium fully live; eases in and out over a few minutes at each end of a window. */
export function stadiumActivity(minutes: number, windows: readonly StadiumWindow[]) {
  const ease = (t: number) => { const c = Math.max(0, Math.min(1, t)); return c * c * (3 - 2 * c); };
  let level = 0;
  for (const w of windows) level = Math.max(level, Math.min(ease((minutes - w.start) / STADIUM_RAMP_MINUTES), ease((w.end - minutes) / STADIUM_RAMP_MINUTES)));
  return level;
}

/** `?game=HH:MM` previews a home game with that St. Louis first-pitch time, on a minutes-after-midnight axis. */
export function previewGameWindow(firstPitchMinutes: number): StadiumWindow {
  return { start: firstPitchMinutes - GAME_LEAD_MINUTES, end: firstPitchMinutes + GAME_ESTIMATED_MINUTES + GAME_TAIL_MINUTES };
}

const NONE: StadiumWindow[] = [];
let snapshot: StadiumWindow[] = NONE;
const listeners = new Set<() => void>();
let timer: ReturnType<typeof setInterval> | undefined;

export async function refreshCardinalsSchedule() {
  let next = NONE;
  try {
    const now = new Date();
    const response = await fetch(cardinalsScheduleUrl(now), { signal: AbortSignal.timeout(12000) });
    if (response.ok) { const parsed = parseHomeGameWindows(await response.json(), now.getTime()); if (parsed.length) next = parsed; }
  } catch { /* fail safe: the stadium follows the normal city cycle */ }
  snapshot = next;
  listeners.forEach(listener => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  if (listeners.size === 1) { void refreshCardinalsSchedule(); timer = setInterval(() => { if (!document.hidden) void refreshCardinalsSchedule(); }, SCHEDULE_REFRESH_MS); }
  return () => { listeners.delete(listener); if (!listeners.size) { clearInterval(timer); timer = undefined; } };
}
export const useCardinalsHomeGames = () => useSyncExternalStore(subscribe, () => snapshot, () => NONE);
