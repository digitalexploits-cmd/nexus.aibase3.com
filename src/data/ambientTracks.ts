import zen from '@/assets/ambient/that-zen-moment.mp3.asset.json';
import equatorial from '@/assets/ambient/equatorial-complex.mp3.asset.json';
import morning from '@/assets/ambient/morning.mp3.asset.json';
import evening from '@/assets/ambient/evening.mp3.asset.json';

// Original recordings, unchanged. Catalog and per-track credits verified 2026-12-07.
const MUSIC_TRACKS = [
  { name: 'That Zen Moment', url: zen.url, isrc: 'USUAN2400001' },
  { name: 'Equatorial Complex', url: equatorial.url, isrc: 'USUAN2300008' },
  { name: 'Morning', url: morning.url, isrc: 'USUAN2300003' },
  { name: 'Evening', url: evening.url, isrc: 'USUAN2300002' },
].map(track => ({ ...track, author: 'Kevin MacLeod', license: 'CC BY 4.0',
  licenseUrl: 'https://creativecommons.org/licenses/by/4.0/',
  creditUrl: `https://incompetech.com/music/royalty-free/index.html?isrc=${track.isrc}`,
  sourceUrl: `https://incompetech.com/music/royalty-free/mp3-royaltyfree/${encodeURIComponent(track.name)}.mp3`,
}));

const NATURE_TRACKS = [
  { name: 'Rain', author: 'ezwa', license: 'Public domain',
    url: 'https://upload.wikimedia.org/wikipedia/commons/0/0e/Rain_%281%29.ogg',
    sourceUrl: 'https://commons.wikimedia.org/wiki/File:Rain_(1).ogg' },
  { name: 'Ocean Waves', author: 'Luftrum', license: 'CC BY 3.0',
    url: 'https://upload.wikimedia.org/wikipedia/commons/f/f1/Oceanwavescrushing.ogg',
    sourceUrl: 'https://commons.wikimedia.org/wiki/File:Oceanwavescrushing.ogg',
    licenseUrl: 'https://creativecommons.org/licenses/by/3.0/' },
  { name: 'Forest Ambience', author: 'nille', license: 'Public domain',
    url: 'https://upload.wikimedia.org/wikipedia/commons/0/0a/20090610_0_ambience.ogg',
    sourceUrl: 'https://commons.wikimedia.org/wiki/File:20090610_0_ambience.ogg' },
  { name: 'Night Crickets', author: 'DrTrumpet', license: 'CC BY-SA 4.0',
    url: 'https://upload.wikimedia.org/wikipedia/commons/7/71/Audio_H%C3%B6rbild_Grillenzirpen_-_nachts_um_3_im_F%C3%B6hrenwald_M%C3%B6dling.ogg',
    sourceUrl: 'https://commons.wikimedia.org/wiki/File:Audio_H%C3%B6rbild_Grillenzirpen_-_nachts_um_3_im_F%C3%B6hrenwald_M%C3%B6dling.ogg',
    licenseUrl: 'https://creativecommons.org/licenses/by-sa/4.0/' },
].map(track => ({ ...track, creditUrl: track.sourceUrl, licenseUrl: track.licenseUrl ?? track.sourceUrl }));

export const AMBIENT_TRACKS = [...MUSIC_TRACKS, ...NATURE_TRACKS];

export function nextTrackIndex(index: number, direction: number, count = AMBIENT_TRACKS.length) {
  return (index + direction + count) % count;
}