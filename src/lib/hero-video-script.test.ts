// @vitest-environment jsdom
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

// public/js/hero-video.js ships untranspiled, so it is exercised as-is rather than imported.
const script = readFileSync(resolve(process.cwd(), 'public/js/hero-video.js'), 'utf8');

function mount({ reducedMotion = false, saveData = false } = {}) {
  document.body.innerHTML = `
    <video id="hero-video" muted loop playsinline preload="none"></video>
    <button id="hero-video-toggle" type="button" hidden></button>`;
  window.matchMedia = vi.fn().mockReturnValue({ matches: reducedMotion }) as never;
  Object.defineProperty(navigator, 'connection', { value: { saveData }, configurable: true });

  const video = document.getElementById('hero-video') as HTMLVideoElement;
  let paused = true;
  Object.defineProperty(video, 'paused', { get: () => paused });
  const play = vi.fn(() => {
    paused = false;
    return Promise.resolve();
  });
  const pause = vi.fn(() => {
    paused = true;
  });
  video.play = play;
  video.pause = pause;

  new Function(script)();
  return {
    video,
    toggle: document.getElementById('hero-video-toggle') as HTMLButtonElement,
    play,
    pause,
  };
}

describe('hero-video.js', () => {
  beforeEach(() => {
    document.body.innerHTML = '';
  });
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('starts the loop and reveals a pause control', () => {
    const { toggle, play } = mount();
    expect(play).toHaveBeenCalledOnce();
    expect(toggle.hidden).toBe(false);
    expect(toggle.getAttribute('aria-label')).toBe('Pausar el video de fondo');
    expect(toggle.getAttribute('aria-pressed')).toBe('false');
  });

  it('pauses and resumes from the control', () => {
    const { toggle, play, pause } = mount();
    toggle.click();
    expect(pause).toHaveBeenCalledOnce();
    expect(toggle.getAttribute('aria-label')).toBe('Reproducir el video de fondo');
    expect(toggle.getAttribute('aria-pressed')).toBe('true');
    toggle.click();
    expect(play).toHaveBeenCalledTimes(2);
    expect(toggle.getAttribute('aria-label')).toBe('Pausar el video de fondo');
  });

  it('never starts for reduced motion, but can be started by hand', () => {
    const { toggle, play } = mount({ reducedMotion: true });
    expect(play).not.toHaveBeenCalled();
    expect(toggle.getAttribute('aria-label')).toBe('Reproducir el video de fondo');
    toggle.click();
    expect(play).toHaveBeenCalledOnce();
  });

  it('waits for the page to finish loading before starting', () => {
    Object.defineProperty(document, 'readyState', { value: 'interactive', configurable: true });
    const { play } = mount();
    expect(play).not.toHaveBeenCalled();
    window.dispatchEvent(new Event('load'));
    expect(play).toHaveBeenCalledOnce();
    Object.defineProperty(document, 'readyState', { value: 'complete', configurable: true });
  });

  it('reveals the video only once it is actually playing', () => {
    const { video } = mount();
    expect(video.hasAttribute('data-playing')).toBe(false);
    video.dispatchEvent(new Event('playing'));
    expect(video.hasAttribute('data-playing')).toBe(true);
  });

  it('never starts with data saver on', () => {
    const { play } = mount({ saveData: true });
    expect(play).not.toHaveBeenCalled();
  });

  it('falls back to the poster when the browser refuses autoplay', async () => {
    document.body.innerHTML = '';
    const { toggle, video } = mount();
    video.play = vi.fn(() => Promise.reject(new Error('NotAllowedError')));
    toggle.click(); // pause
    toggle.click(); // play, refused
    await Promise.resolve();
    await Promise.resolve();
    expect(toggle.getAttribute('aria-label')).toBe('Reproducir el video de fondo');
  });
});
