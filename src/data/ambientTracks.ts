import zen from '@/assets/ambient/that-zen-moment.mp3.asset.json';
import equatorial from '@/assets/ambient/equatorial-complex.mp3.asset.json';
import morning from '@/assets/ambient/morning.mp3.asset.json';
import evening from '@/assets/ambient/evening.mp3.asset.json';

// Original recordings, unchanged. Catalog and per-track credits verified 2026-12-07.
export const AMBIENT_TRACKS = [
  { name: 'That Zen Moment', url: zen.url, isrc: 'USUAN2400001' },
  { name: 'Equatorial Complex', url: equatorial.url, isrc: 'USUAN2300008' },
  { name: 'Morning', url: morning.url, isrc: 'USUAN2300003' },
  { name: 'Evening', url: evening.url, isrc: 'USUAN2300002' },
].map(track => ({ ...track, author: 'Kevin MacLeod', license: 'CC BY 4.0',
  licenseUrl: 'https://creativecommons.org/licenses/by/4.0/',
  creditUrl: `https://incompetech.com/music/royalty-free/index.html?isrc=${track.isrc}`,
  sourceUrl: `https://incompetech.com/music/royalty-free/mp3-royaltyfree/${encodeURIComponent(track.name)}.mp3`,
}));

export function nextTrackIndex(index: number, direction: number, count = AMBIENT_TRACKS.length) {
  return (index + direction + count) % count;
}