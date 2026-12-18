import { describe, expect, it } from 'vitest';
import { cardinalsScheduleUrl, parseHomeGameWindows, previewGameWindow, stadiumActivity } from './cardinalsSchedule';

const game = (gameDate: string, officialDate: string, o: { homeId?: number; state?: string; detailed?: string; tbd?: boolean } = {}) => ({
  gameDate, officialDate,
  status: { abstractGameState: o.state ?? 'Preview', detailedState: o.detailed ?? 'Scheduled', startTimeTBD: o.tbd ?? false },
  teams: { home: { team: { id: o.homeId ?? 138 } }, away: { team: { id: o.homeId === 138 || o.homeId === undefined ? 140 : 138 } } },
  venue: { name: 'Busch Stadium' },
});
const feed = (...games: unknown[]) => ({ dates: [{ date: '2026-06-01', games }] });
const min = (iso: string) => Date.parse(iso) / 60000;
const fetched = Date.parse('2026-06-01T12:00:00Z');

describe('Busch Stadium game days', () => {
  it('is active from an hour before first pitch until an hour after first pitch + 3.5 hours', () => {
    const w = parseHomeGameWindows(feed(game('2026-06-01T23:45:00Z', '2026-06-01')), fetched);
    expect(w).toEqual([{ start: min('2026-06-01T22:45:00Z'), end: min('2026-06-02T04:15:00Z') }]);
    expect(stadiumActivity(min('2026-06-01T22:30:00Z'), w)).toBe(0);
    expect(stadiumActivity(min('2026-06-01T23:45:00Z'), w)).toBe(1);
    expect(stadiumActivity(min('2026-06-02T04:00:00Z'), w)).toBe(1);
    expect(stadiumActivity(min('2026-06-02T04:20:00Z'), w)).toBe(0);
  });
  it('stays lit past midnight for a late game', () => {
    // 9:15 PM Central first pitch; 12:30 AM Central is still inside the window.
    const w = parseHomeGameWindows(feed(game('2026-06-02T02:15:00Z', '2026-06-01')), fetched);
    expect(stadiumActivity(min('2026-06-02T05:30:00Z'), w)).toBe(1);
    expect(stadiumActivity(min('2026-06-02T07:00:00Z'), w)).toBe(0);
  });
  it('counts home games only', () => {
    expect(parseHomeGameWindows(feed(game('2026-06-01T23:45:00Z', '2026-06-01', { homeId: 112 })), fetched)).toEqual([]);
  });
  it('ignores postponed, cancelled and time-TBD games', () => {
    expect(parseHomeGameWindows(feed(
      game('2026-06-01T23:45:00Z', '2026-06-01', { detailed: 'Postponed' }),
      game('2026-06-01T23:45:00Z', '2026-06-01', { detailed: 'Cancelled' }),
      game('2026-06-01T07:33:00Z', '2026-06-01', { tbd: true }),
    ), fetched)).toEqual([]);
  });
  it('merges a doubleheader into one window from the earliest first pitch to the latest end', () => {
    const w = parseHomeGameWindows(feed(game('2026-06-01T18:15:00Z', '2026-06-01'), game('2026-06-01T23:45:00Z', '2026-06-01')), fetched);
    expect(w).toEqual([{ start: min('2026-06-01T17:15:00Z'), end: min('2026-06-02T04:15:00Z') }]);
    expect(stadiumActivity(min('2026-06-01T22:30:00Z'), w)).toBe(1);
  });
  it('keeps the stadium lit while the feed reports a game still in progress past the estimate', () => {
    const late = Date.parse('2026-06-02T04:30:00Z');
    const w = parseHomeGameWindows(feed(game('2026-06-01T23:45:00Z', '2026-06-01', { state: 'Live', detailed: 'In Progress' })), late);
    expect(w[0].end).toBe(late / 60000 + 60);
  });
  it('fails safe on an empty, missing or malformed feed', () => {
    for (const bad of [null, undefined, {}, { dates: [] }, { dates: 'x' }, { dates: [{ games: [{}] }] }, 'oops']) expect(parseHomeGameWindows(bad, fetched)).toEqual([]);
    expect(stadiumActivity(min('2026-06-01T23:45:00Z'), [])).toBe(0);
  });
  it('eases in and out rather than switching', () => {
    const w = [previewGameWindow(19 * 60 + 15)];
    const mid = stadiumActivity(18 * 60 + 20, w);
    expect(mid).toBeGreaterThan(0); expect(mid).toBeLessThan(1);
    const out = stadiumActivity(23 * 60 + 40, w);
    expect(out).toBeGreaterThan(0); expect(out).toBeLessThan(1);
  });
  it('asks the MLB feed for yesterday through six days ahead on the St. Louis calendar', () => {
    expect(cardinalsScheduleUrl(new Date('2026-06-02T03:00:00Z'))).toBe('https://statsapi.mlb.com/api/v1/schedule?sportId=1&teamId=138&startDate=2026-05-31&endDate=2026-06-07');
  });
});
