import { useSyncExternalStore } from 'react';

export const WEATHER_REFRESH_MS = 20 * 60 * 1000;
export const WEATHER_URL = 'https://api.open-meteo.com/v1/forecast?latitude=38.627&longitude=-90.199&current=temperature_2m,weather_code,wind_speed_10m,wind_direction_10m&daily=sunrise,sunset&temperature_unit=fahrenheit&wind_speed_unit=mph&timezone=America%2FChicago';
export interface StLouisWeather {
  temperatureF: number;
  weatherCode: number;
  condition: string;
  windMph: number;
  /** Direction the wind comes FROM, degrees (0 = north). Optional: older responses may omit it. */
  windDirection?: number;
  observedAt: string;
  sunrise: string;
  sunset: string;
  fetchedAt: number;
}

export function weatherCondition(code: number): string {
  if (code === 0) return 'Clear';
  if (code === 1) return 'Mostly clear';
  if (code === 2) return 'Partly cloudy';
  if (code === 3) return 'Overcast';
  if ([45, 48].includes(code)) return 'Fog';
  if ([51, 53, 55].includes(code)) return 'Drizzle';
  if ([56, 57].includes(code)) return 'Freezing drizzle';
  if ([61, 63, 65].includes(code)) return 'Rain';
  if ([66, 67].includes(code)) return 'Freezing rain';
  if ([71, 73, 75, 77].includes(code)) return 'Snow';
  if ([80, 81, 82].includes(code)) return 'Rain showers';
  if ([85, 86].includes(code)) return 'Snow showers';
  if ([95, 96, 99].includes(code)) return 'Thunderstorm';
  return 'Unknown condition';
}

export function parseStLouisWeather(data: unknown): StLouisWeather {
  const d = data as { current?: Record<string, unknown>; daily?: { sunrise?: unknown[]; sunset?: unknown[] } };
  const c = d?.current;
  const sunrise = d?.daily?.sunrise?.[0];
  const sunset = d?.daily?.sunset?.[0];
  if (!c || typeof c.temperature_2m !== 'number' || !Number.isFinite(c.temperature_2m)
    || typeof c.weather_code !== 'number' || !Number.isFinite(c.weather_code)
    || typeof c.wind_speed_10m !== 'number' || !Number.isFinite(c.wind_speed_10m)
    || typeof c.time !== 'string' || typeof sunrise !== 'string' || typeof sunset !== 'string') {
    throw new Error('Incomplete weather response');
  }
  return { temperatureF: c.temperature_2m, weatherCode: c.weather_code, condition: weatherCondition(c.weather_code),
    windMph: c.wind_speed_10m, windDirection: typeof c.wind_direction_10m === 'number' && Number.isFinite(c.wind_direction_10m) ? c.wind_direction_10m : undefined, observedAt: c.time, sunrise, sunset, fetchedAt: Date.now() };
}

let snapshot: StLouisWeather | null = null;
const listeners = new Set<() => void>();
let timer: ReturnType<typeof setInterval> | undefined;
let controller: AbortController | undefined;
export const getStLouisWeather = () => snapshot;

export async function refreshStLouisWeather() {
  controller?.abort();
  const request = new AbortController();
  controller = request;
  const timeout = setTimeout(() => request.abort(), 12000);
  try {
    const response = await fetch(WEATHER_URL, { signal: request.signal });
    if (!response.ok) throw new Error('Weather unavailable');
    const result = parseStLouisWeather(await response.json());
    if (controller === request) snapshot = result;
  } catch {
    if (controller === request) snapshot = null;
  } finally {
    clearTimeout(timeout);
    if (controller === request) listeners.forEach(listener => listener());
  }
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  if (listeners.size === 1) {
    void refreshStLouisWeather();
    timer = setInterval(() => void refreshStLouisWeather(), WEATHER_REFRESH_MS);
  }
  return () => {
    listeners.delete(listener);
    if (!listeners.size) { clearInterval(timer); timer = undefined; controller?.abort(); }
  };
}
export const useStLouisWeather = () => useSyncExternalStore(subscribe, getStLouisWeather, () => null);
export function stLouisTime(date: Date) {
  return new Intl.DateTimeFormat('en-US', { timeZone: 'America/Chicago', hour: '2-digit', minute: '2-digit', second: '2-digit' }).format(date);
}