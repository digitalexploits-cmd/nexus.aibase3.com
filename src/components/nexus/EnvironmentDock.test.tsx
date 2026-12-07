import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { EnvironmentDock } from './EnvironmentDock';
import { AMBIENT_TRACKS, nextTrackIndex } from '@/data/ambientTracks';

vi.mock('@/services/stLouisWeather', () => ({ useStLouisWeather: () => null, stLouisTime: () => '09:35:00 PM' }));
afterEach(() => vi.unstubAllGlobals());
describe('manual ambient audio', () => {
  it('never constructs audio until Play, and paused track switching does not load', async () => {
    const player = { src: '', preload: '', loop: false, volume: 0, play: vi.fn().mockResolvedValue(undefined), pause: vi.fn() };
    const AudioMock = vi.fn(function () { return player; });
    vi.stubGlobal('Audio', AudioMock);
    render(<EnvironmentDock />);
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
  it('wraps verified tracks in both directions', () => {
    expect(AMBIENT_TRACKS.length).toBe(4);
    expect(nextTrackIndex(3, 1)).toBe(0);
    expect(nextTrackIndex(0, -1)).toBe(3);
    expect(AMBIENT_TRACKS.every(track => track.license === 'CC BY 4.0')).toBe(true);
  });
});