import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { EnvironmentDock } from './EnvironmentDock';
import { MemoryRouter } from 'react-router-dom';
import { AMBIENT_TRACKS, nextTrackIndex } from '@/data/ambientTracks';

vi.mock('@/services/stLouisWeather', () => ({ useStLouisWeather: () => null, stLouisTime: () => '09:35:00 PM' }));
vi.mock('@/services/cardinalsSchedule', () => ({ useCardinalsHomeGames: () => [], gameBoxText: () => null }));
afterEach(() => vi.unstubAllGlobals());
describe('manual ambient audio', () => {
  it('never constructs audio until Play, and paused track switching does not load', async () => {
    const player = { src: '', preload: '', loop: false, volume: 0, play: vi.fn().mockResolvedValue(undefined), pause: vi.fn() };
    const AudioMock = vi.fn(function () { return player; });
    vi.stubGlobal('Audio', AudioMock);
    render(<MemoryRouter><EnvironmentDock /></MemoryRouter>);
    expect(AudioMock).not.toHaveBeenCalled();
    expect(screen.queryByLabelText('Play ambient audio')).not.toBeInTheDocument();
    fireEvent.click(screen.getByLabelText('Open audio player'));
    expect(AudioMock).not.toHaveBeenCalled();
    fireEvent.click(screen.getByLabelText('Next ambient track'));
    expect(AudioMock).not.toHaveBeenCalled();
    fireEvent.click(screen.getByLabelText('Play ambient audio'));
    await waitFor(() => expect(player.play).toHaveBeenCalledOnce());
    expect(player.preload).toBe('none');
    expect(player.src).toContain(AMBIENT_TRACKS[1].url);
    fireEvent.click(screen.getByLabelText('Pause ambient audio'));
    expect(player.pause).toHaveBeenCalled();
    fireEvent.click(screen.getByLabelText('Next ambient track'));
    expect(player.play).toHaveBeenCalledOnce();
  });
  it('keeps playback running when collapsed and can pause without reopening', async () => {
    const player = { src: '', preload: '', loop: false, volume: 0, play: vi.fn().mockResolvedValue(undefined), pause: vi.fn() };
    vi.stubGlobal('Audio', vi.fn(function () { return player; }));
    render(<MemoryRouter><EnvironmentDock /></MemoryRouter>);
    fireEvent.click(screen.getByLabelText('Open audio player'));
    fireEvent.click(screen.getByLabelText('Play ambient audio'));
    await waitFor(() => expect(screen.getByLabelText('Pause ambient audio')).toBeInTheDocument());
    fireEvent.click(screen.getByLabelText('Close audio player'));
    expect(player.pause).not.toHaveBeenCalled();
    fireEvent.click(screen.getByLabelText('Pause ambient audio'));
    expect(player.pause).toHaveBeenCalledOnce();
    expect(screen.queryByLabelText('Pause ambient audio')).not.toBeInTheDocument();
    expect(screen.getByLabelText('Open audio player')).toBeInTheDocument();
  });
  it('selects any of the eight tracks without loading audio while paused', () => {
    const AudioMock = vi.fn();
    vi.stubGlobal('Audio', AudioMock);
    render(<MemoryRouter><EnvironmentDock /></MemoryRouter>);
    fireEvent.click(screen.getByLabelText('Open audio player'));
    for (const track of AMBIENT_TRACKS) {
      const choice = screen.getByRole('button', { name: track.name });
      fireEvent.click(choice);
      expect(choice).toHaveAttribute('aria-pressed', 'true');
    }
    expect(AudioMock).not.toHaveBeenCalled();
  });
  it('requires license and source metadata for every admitted track', () => {
    for (const track of AMBIENT_TRACKS) {
      expect(track.license).toBeTruthy();
      expect(new URL(track.licenseUrl).protocol).toBe('https:');
      expect(['incompetech.com', 'commons.wikimedia.org']).toContain(new URL(track.creditUrl).hostname);
      expect(new URL(track.sourceUrl).protocol).toBe('https:');
    }
  });
  it('wraps verified tracks in both directions', () => {
    expect(AMBIENT_TRACKS.length).toBe(8);
    expect(nextTrackIndex(7, 1)).toBe(0);
    expect(nextTrackIndex(0, -1)).toBe(7);
    expect(AMBIENT_TRACKS.slice(0, 4).every(track => track.author === 'Kevin MacLeod' && track.license === 'CC BY 4.0')).toBe(true);
    expect(AMBIENT_TRACKS.slice(4).map(track => [track.name, track.author, track.license])).toEqual([
      ['Rain', 'ezwa', 'Public domain'], ['Ocean Waves', 'Luftrum', 'CC BY 3.0'],
      ['Forest Ambience', 'nille', 'Public domain'], ['Night Crickets', 'DrTrumpet', 'CC BY-SA 4.0'],
    ]);
    expect(AMBIENT_TRACKS[4].url).toBe('https://upload.wikimedia.org/wikipedia/commons/0/0e/Rain_%281%29.ogg');
    expect(AMBIENT_TRACKS[5].url).toBe('https://upload.wikimedia.org/wikipedia/commons/f/f1/Oceanwavescrushing.ogg');
    expect(AMBIENT_TRACKS[6].url).toBe('https://upload.wikimedia.org/wikipedia/commons/0/0a/20090610_0_ambience.ogg');
    expect(AMBIENT_TRACKS[7].url).toBe('https://upload.wikimedia.org/wikipedia/commons/7/71/Audio_H%C3%B6rbild_Grillenzirpen_-_nachts_um_3_im_F%C3%B6hrenwald_M%C3%B6dling.ogg');
  });
});