import { useSyncExternalStore } from 'react';

/**
 * Real St. Louis Cardinals home games at Busch Stadium, from the free public MLB Stats API (no key):
 * the week's schedule (with linescore) plus the live feed of the game around now, refreshed about once a minute.
 * The rotunda's stadium and compact game box show only what the feed reports. Any failed or incomplete response
 * leaves the stadium on the normal city cycle with no game box; nothing is ever filled in.
 */
export const CARDINALS_TEAM_ID = 138;
export const GAME_LEAD_MINUTES = 60, GAME_TAIL_MINUTES = 60, GAME_ESTIMATED_MINUTES = 210, STADIUM_RAMP_MINUTES = 10;
export const SCHEDULE_REFRESH_MS = 60 * 1000;
const INACTIVE_STATES = /postponed|cancel|suspended/i;
const MIN = 60000;

/** A span when the stadium is live, in minutes on any consistent time axis (epoch minutes for the real feed). */
export type StadiumWindow = { start: number; end: number };
export interface HomeGame {
  pk: number;
  /** Official game date on the St. Louis calendar; doubleheader games share it. */
  day: string;
  firstPitchMs: number;
  state: 'pre' | 'live' | 'final';
  /** Opposing team abbreviation exactly as the feed gives it. */
  opponent: string;
  stlRuns: number | null;
  oppRuns: number | null;
  inning: number | null;
  inningState: string | null;
  outs: number | null;
  /** Actual end when the live feed reports first pitch and duration; otherwise estimated. */
  endMs: number | null;
  /** When the feed last reported this game in progress. */
  seenLiveMs: number | null;
}

const chicagoDate = (date: Date) => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Chicago' }).format(date);
/** Yesterday through six days ahead on the St. Louis calendar, so a late game still counts after midnight. */
export function cardinalsScheduleUrl(now: Date) {
  const day = 24 * 60 * 60 * 1000;
  return `https://statsapi.mlb.com/api/v1/schedule?sportId=1&teamId=${CARDINALS_TEAM_ID}&startDate=${chicagoDate(new Date(now.getTime() - day))}&endDate=${chicagoDate(new Date(now.getTime() + 6 * day))}&hydrate=linescore,team`;
}
/** Search beyond this week so the next published home game can be shown, including offseason. */
export function nextHomeScheduleUrl(now: Date) {
  const day = 86400000;
  return `https://statsapi.mlb.com/api/v1/schedule?sportId=1&teamId=${CARDINALS_TEAM_ID}&startDate=${chicagoDate(new Date(now.getTime() + 7 * day))}&endDate=${chicagoDate(new Date(now.getTime() + 370 * day))}&hydrate=linescore,team`;
}
/** Live feed trimmed to the few fields the scoreboard needs (the full feed is far larger). */
export const liveFeedUrl = (pk: number) => `https://statsapi.mlb.com/api/v1.1/game/${pk}/feed/live?fields=gamePk,gameData,status,abstractGameState,detailedState,teams,away,home,abbreviation,id,gameInfo,firstPitch,gameDurationMinutes,liveData,linescore,currentInning,isTopInning,inningState,outs,runs`;

const num = (v: unknown) => typeof v === 'number' && Number.isFinite(v) ? v : null;
const gameState = (abstract: unknown): HomeGame['state'] => abstract === 'Live' ? 'live' : abstract === 'Final' ? 'final' : 'pre';
type Linescore = { currentInning?: unknown; inningState?: unknown; outs?: unknown; teams?: { home?: { runs?: unknown }; away?: { runs?: unknown } } };
const score = (ls: Linescore | undefined) => ({
  stlRuns: num(ls?.teams?.home?.runs), oppRuns: num(ls?.teams?.away?.runs), inning: num(ls?.currentInning),
  inningState: typeof ls?.inningState === 'string' ? ls.inningState : null, outs: num(ls?.outs),
});

/** Home games only; postponed, cancelled and time-TBD games and games without a named opponent are left out. */
export function parseHomeGames(data: unknown, fetchedAtMs: number): HomeGame[] {
  const dates = (data as { dates?: unknown })?.dates;
  if (!Array.isArray(dates)) return [];
  const games: HomeGame[] = [];
  for (const d of dates) for (const g of Array.isArray(d?.games) ? d.games : []) {
    const home = g?.teams?.home, opponent = g?.teams?.away?.team?.abbreviation, firstPitchMs = Date.parse(g?.gameDate), pk = num(g?.gamePk);
    const isHome = home?.team?.id === CARDINALS_TEAM_ID && home?.isHome !== false
      && (!g?.venue?.name || g.venue.name === 'Busch Stadium');
    if (!isHome || pk == null || !Number.isFinite(firstPitchMs) || typeof opponent !== 'string' || !opponent
      || g?.status?.startTimeTBD === true || INACTIVE_STATES.test(String(g?.status?.detailedState ?? ''))) continue;
    const state = gameState(g?.status?.abstractGameState);
    games.push({ pk, day: String(g?.officialDate ?? d?.date ?? firstPitchMs), firstPitchMs, state, opponent, ...score(g?.linescore), endMs: null, seenLiveMs: state === 'live' ? fetchedAtMs : null });
  }
  return games;
}

/** Overlays the live feed on a scheduled game. Returns null when the feed is not this Cardinals home game. */
export function applyLiveFeed(game: HomeGame, feed: unknown, fetchedAtMs: number): HomeGame | null {
  const f = feed as { gamePk?: unknown; gameData?: { status?: { abstractGameState?: unknown; detailedState?: unknown }; teams?: { home?: { id?: unknown }; away?: { abbreviation?: unknown } }; gameInfo?: { firstPitch?: unknown; gameDurationMinutes?: unknown } }; liveData?: { linescore?: Linescore } };
  const opponent = f?.gameData?.teams?.away?.abbreviation;
  if (f?.gamePk !== game.pk || f?.gameData?.teams?.home?.id !== CARDINALS_TEAM_ID || typeof opponent !== 'string' || !opponent || !f?.gameData?.status) return null;
  if (INACTIVE_STATES.test(String(f.gameData.status.detailedState ?? ''))) return null;
  const state = gameState(f.gameData.status.abstractGameState);
  const pitched = Date.parse(String(f.gameData.gameInfo?.firstPitch ?? '')), duration = num(f.gameData.gameInfo?.gameDurationMinutes);
  return { ...game, state, opponent, ...score(f.liveData?.linescore),
    endMs: state === 'final' && Number.isFinite(pitched) && duration != null ? pitched + duration * MIN : null,
    seenLiveMs: state === 'live' ? fetchedAtMs : game.seenLiveMs };
}

/** Game end in epoch ms: the reported end, else first pitch + 3.5 hours, stretched while the feed still shows it in progress. */
export function gameEndMs(game: HomeGame) {
  if (game.endMs != null) return game.endMs;
  const estimate = game.firstPitchMs + GAME_ESTIMATED_MINUTES * MIN;
  return game.state === 'live' && game.seenLiveMs != null ? Math.max(estimate, game.seenLiveMs) : estimate;
}

/** One window per game day: an hour before the earliest first pitch to an hour after the latest game end (doubleheaders merge). */
export function stadiumWindows(games: readonly HomeGame[]): StadiumWindow[] {
  const days = new Map<string, StadiumWindow>();
  for (const g of games) {
    const start = g.firstPitchMs / MIN - GAME_LEAD_MINUTES, end = gameEndMs(g) / MIN + GAME_TAIL_MINUTES, day = days.get(g.day);
    days.set(g.day, day ? { start: Math.min(day.start, start), end: Math.max(day.end, end) } : { start, end });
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

/** The game the scoreboard shows right now: the one in progress, else the next to start, else the latest final — within today's active window only. */
export function scoreboardGame(games: readonly HomeGame[], nowMs: number): HomeGame | null {
  const t = nowMs / MIN;
  for (const day of new Set(games.map(g => g.day))) {
    const today = games.filter(g => g.day === day), [w] = stadiumWindows(today);
    if (!w || t < w.start || t > w.end) continue;
    const byPitch = [...today].sort((a, b) => a.firstPitchMs - b.firstPitchMs);
    return byPitch.find(g => g.state === 'live') ?? byPitch.find(g => g.state === 'pre') ?? byPitch.reverse().find(g => g.state === 'final') ?? null;
  }
  return null;
}

/** The scoreboard's two lines, built only from feed values. Returns null when a needed value is missing. */
export function scoreboardLines(game: HomeGame): [string, string] | null {
  const scoreLine = game.stlRuns != null && game.oppRuns != null ? `STL ${game.stlRuns} — ${game.opponent} ${game.oppRuns}` : null;
  if (game.state === 'final') return scoreLine ? ['FINAL', scoreLine] : null;
  if (game.state === 'live' && scoreLine && game.inning != null) {
    const half = game.inningState === 'Top' ? 'TOP' : game.inningState === 'Bottom' ? 'BOT' : game.inningState === 'Middle' ? 'MID' : game.inningState === 'End' ? 'END' : null;
    if (half) return [scoreLine, half === 'TOP' || half === 'BOT' ? `${half} ${game.inning}${game.outs != null ? `, ${game.outs} OUT` : ''}` : `${half} ${game.inning}`];
  }
  if (game.state === 'live') return null;
  const time = new Intl.DateTimeFormat('en-US', { timeZone: 'America/Chicago', hour: 'numeric', minute: '2-digit' }).format(new Date(game.firstPitchMs));
  return [`STL vs ${game.opponent}`, time];
}

/** Today's game remains informative outside the stadium lighting window; a late live game wins after midnight. */
export function gameBoxText(games: readonly HomeGame[], nowMs: number): string | null {
  const today = chicagoDate(new Date(nowMs));
  const ordered = [...games].sort((a, b) => a.firstPitchMs - b.firstPitchMs);
  const current = ordered.find(g => g.state === 'live' && nowMs <= gameEndMs(g) + GAME_TAIL_MINUTES * MIN)
    ?? ordered.find(g => g.day === today && g.state === 'pre')
    ?? [...ordered].reverse().find(g => g.day === today && g.state === 'final');
  if (current) return scoreboardLines(current)?.join(' · ') ?? null;
  const next = ordered.find(g => g.firstPitchMs > nowMs && g.state === 'pre');
  if (!next) return null;
  const date = new Intl.DateTimeFormat('en-US', { timeZone: 'America/Chicago', month: 'short', day: 'numeric' }).format(new Date(next.firstPitchMs)).toUpperCase();
  return `NEXT HOME · vs ${next.opponent} · ${date}`;
}

/** `?game=HH:MM` previews the stadium lighting for a first pitch at that St. Louis time (minutes-after-midnight axis). The scoreboard stays dark: it shows real games only. */
export function previewGameWindow(firstPitchMinutes: number): StadiumWindow {
  return { start: firstPitchMinutes - GAME_LEAD_MINUTES, end: firstPitchMinutes + GAME_ESTIMATED_MINUTES + GAME_TAIL_MINUTES };
}

/**
 * Stadium level shared by every view that shows Busch Stadium: real home-game windows by the wall clock,
 * or the `?game=` lighting preview on the St. Louis minutes-after-midnight axis. 0 without a game.
 */
export function stadiumLevel(games: readonly HomeGame[], nowMs: number, chicagoMinutesNow: number, gamePreview: number | null) {
  if (gamePreview == null) return stadiumActivity(nowMs / 60000, stadiumWindows(games));
  const preview = [previewGameWindow(gamePreview)];
  return Math.max(stadiumActivity(chicagoMinutesNow, preview), stadiumActivity(chicagoMinutesNow + 1440, preview));
}

const NONE: HomeGame[] = [];
let snapshot: HomeGame[] = NONE;
const listeners = new Set<() => void>();
let timer: ReturnType<typeof setInterval> | undefined;
const getJson = async (url: string) => {
  const response = await fetch(url, { signal: AbortSignal.timeout(12000) });
  if (!response.ok) throw new Error('MLB feed unavailable');
  return response.json();
};

export async function refreshCardinalsSchedule() {
  let next = NONE;
  try {
    const now = Date.now();
    let games = parseHomeGames(await getJson(cardinalsScheduleUrl(new Date(now))), now);
    if (!games.some(g => g.state === 'pre' && g.firstPitchMs > now)) {
      const future = parseHomeGames(await getJson(nextHomeScheduleUrl(new Date(now))), now)
        .filter(g => g.state === 'pre' && g.firstPitchMs > now).sort((a, b) => a.firstPitchMs - b.firstPitchMs)[0];
      if (future) games = [...games, future];
    }
    // The live feed is read only for a game around now; if it cannot be read, nothing is shown at all.
    const around = (g: HomeGame) => now >= g.firstPitchMs - GAME_LEAD_MINUTES * MIN && now <= g.firstPitchMs + 9 * 60 * MIN;
    const merged = await Promise.all(games.map(async g => {
      if (!around(g)) return g;
      const live = applyLiveFeed(g, await getJson(liveFeedUrl(g.pk)), Date.now());
      if (!live) throw new Error('MLB live feed mismatch');
      return live;
    }));
    if (merged.length) next = merged;
  } catch { /* fail safe: normal city cycle, dark scoreboard */ }
  snapshot = next;
  listeners.forEach(listener => listener());
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  if (listeners.size === 1) { void refreshCardinalsSchedule(); timer = setInterval(() => { if (!document.hidden) void refreshCardinalsSchedule(); }, SCHEDULE_REFRESH_MS); }
  return () => { listeners.delete(listener); if (!listeners.size) { clearInterval(timer); timer = undefined; } };
}
export const useCardinalsHomeGames = () => useSyncExternalStore(subscribe, () => snapshot, () => NONE);
