import { describe, expect, it } from 'vitest';
import { applyLiveFeed, cardinalsScheduleUrl, gameBoxText, nextHomeScheduleUrl, liveFeedUrl, parseHomeGames, previewGameWindow, scoreboardGame, scoreboardLines, stadiumActivity, stadiumLevel, stadiumWindows } from './cardinalsSchedule';

type Opts = { pk?: number; homeId?: number; state?: string; detailed?: string; tbd?: boolean; opp?: string | null; linescore?: unknown };
const game = (gameDate: string, officialDate: string, o: Opts = {}) => ({
  gamePk: o.pk ?? 1, gameDate, officialDate,
  status: { abstractGameState: o.state ?? 'Preview', detailedState: o.detailed ?? 'Scheduled', startTimeTBD: o.tbd ?? false },
  teams: { home: { team: { id: o.homeId ?? 138, abbreviation: 'STL' } }, away: { team: { id: 112, ...(o.opp === null ? {} : { abbreviation: o.opp ?? 'CHC' }) } } },
  venue: { name: 'Busch Stadium' }, linescore: o.linescore,
});
const ls = (home: number, away: number, inning: number, inningState: string, outs: number) => ({ currentInning: inning, inningState, outs, teams: { home: { runs: home }, away: { runs: away } } });
const feed = (...games: unknown[]) => ({ dates: [{ date: '2026-06-01', games }] });
const ms = (iso: string) => Date.parse(iso), min = (iso: string) => ms(iso) / 60000;
const fetched = ms('2026-06-01T12:00:00Z');
const windows = (data: unknown, at = fetched) => stadiumWindows(parseHomeGames(data, at));

describe('Busch Stadium game days', () => {
  it('is active from an hour before first pitch until an hour after first pitch + 3.5 hours', () => {
    const w = windows(feed(game('2026-06-01T23:45:00Z', '2026-06-01')));
    expect(w).toEqual([{ start: min('2026-06-01T22:45:00Z'), end: min('2026-06-02T04:15:00Z') }]);
    expect(stadiumActivity(min('2026-06-01T22:30:00Z'), w)).toBe(0);
    expect(stadiumActivity(min('2026-06-01T23:45:00Z'), w)).toBe(1);
    expect(stadiumActivity(min('2026-06-02T04:00:00Z'), w)).toBe(1);
    expect(stadiumActivity(min('2026-06-02T04:20:00Z'), w)).toBe(0);
  });
  it('stays lit past midnight for a late game', () => {
    // 9:15 PM Central first pitch; 12:30 AM Central is still inside the window.
    const w = windows(feed(game('2026-06-02T02:15:00Z', '2026-06-01')));
    expect(stadiumActivity(min('2026-06-02T05:30:00Z'), w)).toBe(1);
    expect(stadiumActivity(min('2026-06-02T07:00:00Z'), w)).toBe(0);
  });
  it('counts home games only', () => {
    expect(parseHomeGames(feed(game('2026-06-01T23:45:00Z', '2026-06-01', { homeId: 112 })), fetched)).toEqual([]);
    expect(parseHomeGames(feed({ ...game('2026-06-01T23:45:00Z', '2026-06-01'), venue: { name: 'Spring training park' } }), fetched)).toEqual([]);
  });
  it('ignores postponed, cancelled and time-TBD games, and games without a named opponent', () => {
    expect(parseHomeGames(feed(
      game('2026-06-01T23:45:00Z', '2026-06-01', { detailed: 'Postponed' }),
      game('2026-06-01T23:45:00Z', '2026-06-01', { detailed: 'Cancelled' }),
      game('2026-06-01T07:33:00Z', '2026-06-01', { tbd: true }),
      game('2026-06-01T23:45:00Z', '2026-06-01', { opp: null }),
    ), fetched)).toEqual([]);
  });
  it('merges a doubleheader into one window from the earliest first pitch to the latest end', () => {
    const w = windows(feed(game('2026-06-01T18:15:00Z', '2026-06-01'), game('2026-06-01T23:45:00Z', '2026-06-01', { pk: 2 })));
    expect(w).toEqual([{ start: min('2026-06-01T17:15:00Z'), end: min('2026-06-02T04:15:00Z') }]);
    expect(stadiumActivity(min('2026-06-01T22:30:00Z'), w)).toBe(1);
  });
  it('keeps the stadium lit while the feed reports a game still in progress past the estimate', () => {
    const late = ms('2026-06-02T04:30:00Z');
    const w = windows(feed(game('2026-06-01T23:45:00Z', '2026-06-01', { state: 'Live', detailed: 'In Progress' })), late);
    expect(w[0].end).toBe(late / 60000 + 60);
  });
  it('goes dark an hour after the reported final out', () => {
    const [g] = parseHomeGames(feed(game('2026-06-01T23:45:00Z', '2026-06-01', { state: 'Final', detailed: 'Final' })), fetched);
    const done = applyLiveFeed(g, { gamePk: 1, gameData: { status: { abstractGameState: 'Final', detailedState: 'Final' }, teams: { home: { id: 138 }, away: { abbreviation: 'CHC' } }, gameInfo: { firstPitch: '2026-06-01T23:46:00.000Z', gameDurationMinutes: 157 } }, liveData: { linescore: ls(5, 3, 9, 'Bottom', 3) } }, fetched);
    expect(stadiumWindows([done!])[0].end).toBe(min('2026-06-02T02:23:00Z') + 60);
  });
  it('fails safe on an empty, missing or malformed feed', () => {
    for (const bad of [null, undefined, {}, { dates: [] }, { dates: 'x' }, { dates: [{ games: [{}] }] }, 'oops']) expect(parseHomeGames(bad, fetched)).toEqual([]);
    expect(stadiumActivity(min('2026-06-01T23:45:00Z'), [])).toBe(0);
    expect(scoreboardGame([], fetched)).toBeNull();
  });
  it('rejects a live feed for a different game or a non-home game', () => {
    const [g] = parseHomeGames(feed(game('2026-06-01T23:45:00Z', '2026-06-01')), fetched);
    const live = (pk: number, homeId: number) => ({ gamePk: pk, gameData: { status: { abstractGameState: 'Live' }, teams: { home: { id: homeId }, away: { abbreviation: 'CHC' } } }, liveData: { linescore: ls(1, 0, 2, 'Top', 1) } });
    expect(applyLiveFeed(g, live(99, 138), fetched)).toBeNull();
    expect(applyLiveFeed(g, live(1, 112), fetched)).toBeNull();
    expect(applyLiveFeed(g, {}, fetched)).toBeNull();
  });
  it('eases in and out rather than switching', () => {
    const w = [previewGameWindow(19 * 60 + 15)];
    const mid = stadiumActivity(18 * 60 + 20, w);
    expect(mid).toBeGreaterThan(0); expect(mid).toBeLessThan(1);
    const out = stadiumActivity(23 * 60 + 40, w);
    expect(out).toBeGreaterThan(0); expect(out).toBeLessThan(1);
  });
  it('asks the MLB feed for yesterday through six days ahead with the linescore, and a trimmed live feed', () => {
    expect(cardinalsScheduleUrl(new Date('2026-06-02T03:00:00Z'))).toBe('https://statsapi.mlb.com/api/v1/schedule?sportId=1&teamId=138&startDate=2026-05-31&endDate=2026-06-07&hydrate=linescore,team');
    expect(liveFeedUrl(823050)).toContain('https://statsapi.mlb.com/api/v1.1/game/823050/feed/live?fields=');
  });
});

describe('Busch Stadium scoreboard', () => {
  const pre = game('2026-06-01T23:45:00Z', '2026-06-01');
  it('shows the matchup and first-pitch time before the game', () => {
    const [g] = parseHomeGames(feed(pre), fetched);
    expect(scoreboardLines(g)).toEqual(['STL vs CHC', '6:45 PM']);
  });
  it('shows the score and inning state during the game', () => {
    const [g] = parseHomeGames(feed(game('2026-06-01T23:45:00Z', '2026-06-01', { state: 'Live', detailed: 'In Progress', linescore: ls(5, 3, 7, 'Bottom', 2) })), fetched);
    expect(scoreboardLines(g)).toEqual(['STL 5 — CHC 3', 'BOT 7, 2 OUT']);
  });
  it('marks the final score FINAL after the game', () => {
    const [g] = parseHomeGames(feed(game('2026-06-01T23:45:00Z', '2026-06-01', { state: 'Final', detailed: 'Final', opp: 'TEX', linescore: ls(1, 2, 9, 'Bottom', 3) })), fetched);
    expect(scoreboardLines(g)).toEqual(['FINAL', 'STL 1 — TEX 2']);
  });
  it('never shows a score the feed did not give', () => {
    const [live] = parseHomeGames(feed(game('2026-06-01T23:45:00Z', '2026-06-01', { state: 'Live' })), fetched);
    expect(scoreboardLines(live)).toBeNull();
    const [done] = parseHomeGames(feed(game('2026-06-01T23:45:00Z', '2026-06-01', { state: 'Final' })), fetched);
    expect(scoreboardLines(done)).toBeNull();
  });
  it('is dark outside the active window', () => {
    const games = parseHomeGames(feed(pre), fetched);
    expect(scoreboardGame(games, ms('2026-06-01T22:00:00Z'))).toBeNull();
    expect(scoreboardGame(games, ms('2026-06-01T23:00:00Z'))?.opponent).toBe('CHC');
    expect(scoreboardGame(games, ms('2026-06-02T05:00:00Z'))).toBeNull();
  });
  it('picks the doubleheader game in progress, else the next one, else the last final', () => {
    const g1 = (state: string) => game('2026-06-01T18:15:00Z', '2026-06-01', { pk: 1, state, opp: 'CHC', linescore: ls(4, 1, 9, 'Top', 3) });
    const g2 = (state: string) => game('2026-06-01T23:45:00Z', '2026-06-01', { pk: 2, state, opp: 'CHC', linescore: state === 'Preview' ? undefined : ls(2, 2, 3, 'Top', 0) });
    const at = ms('2026-06-01T22:00:00Z');
    expect(scoreboardGame(parseHomeGames(feed(g1('Live'), g2('Preview')), at), at)?.pk).toBe(1);
    expect(scoreboardGame(parseHomeGames(feed(g1('Final'), g2('Preview')), at), at)?.pk).toBe(2);
    expect(scoreboardGame(parseHomeGames(feed(g1('Final'), g2('Live')), at), at)?.pk).toBe(2);
    expect(scoreboardGame(parseHomeGames(feed(g1('Final'), g2('Final')), at), at)?.pk).toBe(2);
  });
});

describe('Compact Cardinals game box', () => {
  it('shows today before the stadium lighting window opens', () => {
    expect(gameBoxText(parseHomeGames(feed(game('2026-06-01T23:15:00Z', '2026-06-01')), fetched), fetched)).toBe('STL vs CHC · 6:15 PM');
  });
  it('shows the real live score and inning', () => {
    expect(gameBoxText(parseHomeGames(feed(game('2026-06-01T23:15:00Z', '2026-06-01', { state: 'Live', linescore: ls(5, 3, 7, 'Bottom', 2) })), fetched), fetched)).toBe('STL 5 — CHC 3 · BOT 7, 2 OUT');
  });
  it('keeps today’s final score after the lights turn off', () => {
    const at = ms('2026-06-02T04:30:00Z');
    expect(gameBoxText(parseHomeGames(feed(game('2026-06-01T18:15:00Z', '2026-06-01', { state: 'Final', linescore: ls(5, 3, 9, 'Bottom', 3) })), at), at)).toBe('FINAL · STL 5 — CHC 3');
  });
  it('shows the next home game on a non-game day and hides when none is supplied', () => {
    expect(gameBoxText(parseHomeGames(feed(game('2026-06-03T23:15:00Z', '2026-06-03')), fetched), fetched)).toBe('NEXT HOME · vs CHC · JUN 3');
    expect(gameBoxText([], fetched)).toBeNull();
  });
  it('searches beyond the current week across the offseason', () => {
    const url = new URL(nextHomeScheduleUrl(new Date('2026-12-18T18:00:00Z')));
    expect(url.searchParams.get('startDate')).toBe('2026-12-25');
    expect(url.searchParams.get('endDate')).toBe('2027-12-23');
  });
});

describe('shared stadium level (Rotunda and Founder Office)', () => {
  it('is 0 with no games and follows the ?game= lighting preview, including past midnight', () => {
    expect(stadiumLevel([], Date.now(), 1200, null)).toBe(0);
    expect(stadiumLevel([], Date.now(), 19 * 60 + 15, 19 * 60 + 15)).toBe(1);
    expect(stadiumLevel([], Date.now(), 12 * 60, 19 * 60 + 15)).toBe(0);
    expect(stadiumLevel([], Date.now(), 20, 21 * 60)).toBe(1);
  });
});
