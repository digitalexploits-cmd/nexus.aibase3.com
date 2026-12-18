/**
 * Living city-light cycle for the rotunda's exterior view, driven by the St. Louis (Central Time) clock.
 * All times are minutes after local midnight; sunrise and sunset come from the shared weather feed.
 *
 *  - daytime: no artificial lights
 *  - about 25 minutes before sunset to 40 after: lights switch on progressively
 *  - evening until midnight: full night city
 *  - midnight to 1 AM: wind-down to scattered holdouts
 *  - 1 AM until dawn: mostly dark
 *  - dawn: the remaining lights fade as daylight returns
 */
export const CITY_BUILD_LEAD = 25, CITY_BUILD_MINUTES = 65, CITY_WIND_DOWN_MINUTES = 60, CITY_HOLDOUT_SHARE = .12;
const FADE = .1;
const clamp = (t: number) => Math.max(0, Math.min(1, t));
export const smooth = (t: number) => { const c = clamp(t); return c * c * (3 - 2 * c); };

export type CityLevels = { build: number; remain: number; street: number; stadium: number };

export function cityLightLevels(minutes: number, sunrise: number, sunset: number): CityLevels {
  const start = sunset - CITY_BUILD_LEAD;
  if (minutes >= start) {
    const build = smooth((minutes - start) / CITY_BUILD_MINUTES);
    return { build, remain: 1, street: smooth((minutes - start) / 40), stadium: build };
  }
  const dawnStart = sunrise - 40;
  if (minutes < sunrise + 15) {
    const wind = smooth(minutes / CITY_WIND_DOWN_MINUTES);
    const dawn = minutes < dawnStart ? 1 : 1 - smooth((minutes - dawnStart) / 55);
    return { build: 1, remain: (1 - (1 - CITY_HOLDOUT_SHARE) * wind) * dawn, street: (1 - .5 * wind) * dawn, stadium: 1 - wind };
  }
  return { build: 0, remain: 0, street: 0, stadium: 0 };
}

/** How far the exterior has darkened: 0 in daylight, 1 at full night, fading across dusk and dawn. */
export function exteriorNight(minutes: number, sunrise: number, sunset: number) {
  if (minutes >= sunset - 45) return smooth((minutes - (sunset - 45)) / 80);
  if (minutes < sunrise + 30) return minutes < sunrise - 45 ? 1 : 1 - smooth((minutes - (sunrise - 45)) / 75);
  return 0;
}

const fade = (rank: number, level: number) => smooth((level * (1 + FADE) - rank) / FADE);
/** Brightness (0–1) of one light: it switches on in onRank order at dusk and goes dark in offRank order after midnight. */
export const cityLightAlpha = (onRank: number, offRank: number, levels: CityLevels) => Math.min(fade(onRank, levels.build), fade(offRank, levels.remain));

/** `?time=HH:MM` previews a St. Louis clock time for the living scene; returns minutes after midnight or null. */
export function parseTimePreview(search: string, key = 'time') {
  const match = /^(\d{1,2}):(\d{2})$/.exec(new URLSearchParams(search).get(key) ?? '');
  if (!match) return null;
  const h = Number(match[1]), m = Number(match[2]);
  return h < 24 && m < 60 ? h * 60 + m : null;
}
