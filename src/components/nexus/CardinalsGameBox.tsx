import { gameBoxText, useCardinalsHomeGames } from '@/services/cardinalsSchedule';

/** One small feed-only game summary, refreshed with the shared stadium schedule. */
export function CardinalsGameBox() {
  const games = useCardinalsHomeGames();
  const text = gameBoxText(games, Date.now());
  if (!text) return null;
  return <div className="environment-game" data-testid="cardinals-game-box" aria-label="Cardinals home game">
    <span className="text-primary">{text}</span>
  </div>;
}