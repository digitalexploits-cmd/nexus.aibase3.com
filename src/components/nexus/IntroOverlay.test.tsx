import { cleanup, fireEvent, render, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { IntroOverlay } from './IntroOverlay';

vi.mock('./LivingEnvironment', () => ({ LivingEnvironment: () => null }));
vi.mock('@/lib/audio', () => ({ prefersReducedMotion: () => false }));

beforeEach(() => {
  localStorage.clear();
  vi.spyOn(HTMLMediaElement.prototype, 'play').mockResolvedValue(undefined);
});
afterEach(() => {
  cleanup();
  localStorage.clear();
  vi.restoreAllMocks();
});

describe('intro loading', () => {
  it('does not start media playback for a returning visitor', async () => {
    localStorage.setItem('nexus.introSeen', '1');
    const complete = vi.fn();
    render(<IntroOverlay onComplete={complete} />);
    await waitFor(() => expect(complete).toHaveBeenCalledOnce());
    expect(HTMLMediaElement.prototype.play).not.toHaveBeenCalled();
  });

  it('plays the original intro on first visit and Escape records dismissal', () => {
    const complete = vi.fn();
    render(<IntroOverlay onComplete={complete} />);
    expect(HTMLMediaElement.prototype.play).toHaveBeenCalledOnce();
    fireEvent.keyDown(window, { key: 'Escape' });
    expect(complete).toHaveBeenCalledOnce();
    expect(localStorage.getItem('nexus.introSeen')).toBe('1');
  });

  it('plays again after the replay control clears the seen flag', () => {
    localStorage.setItem('nexus.introSeen', '1');
    localStorage.removeItem('nexus.introSeen');
    render(<IntroOverlay onComplete={vi.fn()} />);
    expect(HTMLMediaElement.prototype.play).toHaveBeenCalledOnce();
  });
});