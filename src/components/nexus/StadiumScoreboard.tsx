import { useEffect, useState } from 'react';
import { scoreboardGame, scoreboardLines, stadiumActivity, stadiumWindows, useCardinalsHomeGames } from '@/services/cardinalsSchedule';

/**
 * Busch Stadium scoreboard in the rotunda panorama: real text from the MLB feed, lit only while the stadium is active.
 * x / y are percentages of the panorama image; text size follows the panorama scale (--u).
 */
export function StadiumScoreboard({ x, y }: { x: number; y: number }) {
  const games = useCardinalsHomeGames();
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = setInterval(() => { if (!document.hidden) setNow(Date.now()); }, 5000);
    return () => clearInterval(timer);
  }, []);
  const game = scoreboardGame(games, now), lines = game ? scoreboardLines(game) : null;
  const lit = lines ? stadiumActivity(now / 60000, stadiumWindows(games)) : 0;
  if (!lines || lit <= 0) return null;
  return (
    <div className="rotunda-scoreboard" data-testid="stadium-scoreboard" role="img" aria-label={`Busch Stadium scoreboard: ${lines.join(', ')}`}
      style={{ left: `${x}%`, top: `${y}%`, opacity: lit }}>
      <span className="rotunda-scoreboard-main">{lines[0]}</span>
      <span className="rotunda-scoreboard-sub">{lines[1]}</span>
    </div>
  );
}
