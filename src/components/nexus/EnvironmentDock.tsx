import { useEffect, useRef, useState } from 'react';
import { Loader2, Pause, Play, SkipBack, SkipForward, Volume2, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { AMBIENT_TRACKS, nextTrackIndex } from '@/data/ambientTracks';
import { useLocation } from 'react-router-dom';
import { CardinalsGameBox } from './CardinalsGameBox';
import { stLouisTime, useStLouisWeather } from '@/services/stLouisWeather';

export function EnvironmentDock() {
  const location = useLocation();
  const rotunda = location.pathname === '/' && !['#mission', '#technical', '#capability', '#operations'].includes(location.hash);
  // The game box also rides along in the Founder Office (Bay 01), whose outlook faces Busch Stadium.
  const founderOffice = location.pathname === '/' && location.hash === '#mission';
  const audio = useRef<HTMLAudioElement | null>(null);
  const [index, setIndex] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [loading, setLoading] = useState(false);
  const [volume, setVolume] = useState(0.25);
  const [expanded, setExpanded] = useState(false);
  const opener = useRef<HTMLButtonElement | null>(null);
  const [error, setError] = useState('');
  const [time, setTime] = useState(() => stLouisTime(new Date()));
  const weather = useStLouisWeather();
  const track = AMBIENT_TRACKS[index];
  const intent = useRef(0);

  useEffect(() => {
    const timer = setInterval(() => setTime(stLouisTime(new Date())), 1000);
    return () => { clearInterval(timer); audio.current?.pause(); };
  }, []);

  async function playTrack(next: number) {
    const id = ++intent.current;
    setLoading(true); setError('');
    // The audio element and src are created only following a visitor's Play action.
    const player = audio.current ?? new Audio();
    audio.current = player;
    player.preload = 'none'; player.loop = true; player.volume = volume;
    const url = new URL(AMBIENT_TRACKS[next].url, window.location.origin).href;
    if (player.src !== url) player.src = url;
    try {
      await player.play();
      if (id === intent.current) setPlaying(true);
    } catch {
      if (id === intent.current) { setPlaying(false); setError('Audio unavailable. Try another track.'); }
    } finally { if (id === intent.current) setLoading(false); }
  }

  function pause() {
    ++intent.current; audio.current?.pause(); setPlaying(false); setLoading(false);
  }
  function changeTrack(direction: number) {
    selectTrack(nextTrackIndex(index, direction));
  }
  function selectTrack(next: number) {
    const resume = playing || loading;
    pause(); setIndex(next); setError('');
    // Switching while paused never starts a request or resumes playback.
    if (resume) void playTrack(next);
  }
  function collapse() {
    setExpanded(false);
    requestAnimationFrame(() => opener.current?.focus());
  }

  return (
    <aside className="environment-dock" data-founder-office={founderOffice ? '' : undefined} aria-label="Ambient audio and St. Louis weather">
      <div className="environment-info-stack">
      {weather && <div className="environment-weather text-[11px] leading-relaxed" aria-label="St. Louis live time and weather">
        <div className="flex justify-between gap-2"><span className="text-primary">St. Louis · CT</span><time className="tabular-nums">{time}</time></div>
        <div className="text-muted-foreground">{weather.temperatureF.toFixed(1)}°F · {weather.condition} · Wind {weather.windMph.toFixed(1)} mph</div>
      </div>}
      {(rotunda || founderOffice) && <CardinalsGameBox />}
      </div>
      {!expanded && <div className="environment-audio-compact">
        <Button ref={opener} variant="ghost" className="gap-2" aria-label="Open audio player" aria-expanded={false} aria-controls="ambient-audio-panel" onClick={() => setExpanded(true)}><Volume2 className="h-4 w-4 text-primary" aria-hidden="true" />Audio</Button>
        {(playing || loading) && <Button variant="ghost" size="icon" aria-label="Pause ambient audio" title="Pause ambient audio" onClick={pause}>{loading ? <Loader2 className="animate-spin" aria-hidden="true" /> : <Pause className="text-primary" aria-hidden="true" />}</Button>}
      </div>}
      {expanded && <section id="ambient-audio-panel" className="environment-audio-panel" aria-label="Audio player" onKeyDown={event => { if (event.key === 'Escape') { event.stopPropagation(); collapse(); } }}>
      <div className="flex items-center gap-2">
        <Button size="icon" className="shrink-0" aria-label={playing || loading ? 'Pause ambient audio' : 'Play ambient audio'} title={playing || loading ? 'Pause' : 'Play'} onClick={() => playing || loading ? pause() : void playTrack(index)}>
          {loading ? <Loader2 className="animate-spin" /> : playing ? <Pause /> : <Play />}
        </Button>
        <div className="min-w-0 flex-1"><div className="text-[10px] uppercase text-muted-foreground">Ambient · {index + 1}/{AMBIENT_TRACKS.length}</div><div className="text-xs truncate" title={track.name}>{track.name}</div></div>
        <Button variant="ghost" size="icon" aria-label="Previous ambient track" title="Previous track" onClick={() => changeTrack(-1)}><SkipBack /></Button>
        <Button variant="ghost" size="icon" aria-label="Next ambient track" title="Next track" onClick={() => changeTrack(1)}><SkipForward /></Button>
        <Button variant="ghost" size="icon" aria-label="Close audio player" title="Close audio player" onClick={collapse}><X aria-hidden="true" /></Button>
      </div>
      <div className="mt-2 space-y-2">
        <div className="flex items-center gap-3"><Volume2 className="h-4 w-4 text-primary" aria-hidden="true" /><input className="ambient-volume flex-1 min-w-0" aria-label="Ambient volume" type="range" min="0" max="1" step="0.01" value={volume} onChange={e => { const value = Number(e.target.value); setVolume(value); if (audio.current) audio.current.volume = value; }} /></div>
        <div className="ambient-track-list" role="group" aria-label="Ambient tracks">
          {AMBIENT_TRACKS.map((item, position) => <Button key={item.url} variant="ghost" className="h-auto min-h-9 w-full justify-start text-xs" aria-pressed={position === index} onClick={() => selectTrack(position)}>{item.name}</Button>)}
        </div>
        <p className="text-[10px] leading-relaxed text-muted-foreground"><a className="underline" href={track.creditUrl} target="_blank" rel="noopener noreferrer">{track.name} — {track.author}</a> · <a className="underline" href={track.licenseUrl} target="_blank" rel="noopener noreferrer">{track.license}</a> · Unchanged</p>
      </div>
      {error && <p role="status" className="text-xs text-primary mt-2">{error}</p>}
      </section>}
    </aside>
  );
}