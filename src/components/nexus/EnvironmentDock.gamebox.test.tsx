import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { MemoryRouter } from 'react-router-dom';
import { EnvironmentDock } from './EnvironmentDock';

vi.mock('@/services/stLouisWeather', () => ({ useStLouisWeather: () => null, stLouisTime: () => '09:35:00 PM' }));
vi.mock('@/services/cardinalsSchedule', () => ({ useCardinalsHomeGames: () => [], gameBoxText: () => 'STL 5 — CHC 3 · BOT 7' }));

const show = (entry: string) => render(<MemoryRouter initialEntries={[entry]}><EnvironmentDock /></MemoryRouter>);
describe('Cardinals game box placement', () => {
  it('shows in the Rotunda', () => {
    show('/');
    expect(screen.getByTestId('cardinals-game-box')).toHaveTextContent('STL 5 — CHC 3 · BOT 7');
  });
  it('shows in Bay 01', () => {
    show('/#mission');
    expect(screen.getByTestId('cardinals-game-box')).toBeInTheDocument();
  });
  it.each(['/#technical', '/#capability', '/#operations'])('stays out of %s', entry => {
    show(entry);
    expect(screen.queryByTestId('cardinals-game-box')).not.toBeInTheDocument();
  });
});
