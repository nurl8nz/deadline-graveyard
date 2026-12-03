import { readFileSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { registerServiceWorker } from './register';

const publicDir = resolve(__dirname, '../../public');
const manifest = JSON.parse(readFileSync(resolve(publicDir, 'manifest.webmanifest'), 'utf8'));

describe('manifest', () => {
  it('has required fields', () => {
    expect(manifest.name).toBeTruthy();
    expect(manifest.short_name).toBeTruthy();
    expect(manifest.start_url).toBeTruthy();
    expect(manifest.display).toBe('standalone');
    expect(manifest.theme_color).toBe('#0b0a12');
    expect(manifest.background_color).toBe('#0b0a12');
  });

  it('declares svg, 192 and 512 icons whose files exist', () => {
    const icons = manifest.icons as { src: string; sizes: string; type: string }[];
    expect(icons.some((i) => i.type === 'image/svg+xml')).toBe(true);
    expect(icons.some((i) => i.sizes === '192x192')).toBe(true);
    expect(icons.some((i) => i.sizes === '512x512')).toBe(true);
    for (const i of icons) expect(existsSync(resolve(publicDir, '.' + i.src))).toBe(true);
  });
});

describe('registerServiceWorker', () => {
  const register = vi.fn();
  const setSecure = (v: boolean) =>
    Object.defineProperty(window, 'isSecureContext', { value: v, configurable: true });
  const setReady = (v: string) =>
    Object.defineProperty(document, 'readyState', { value: v, configurable: true });

  beforeEach(() => {
    register.mockReset().mockResolvedValue({});
    Object.defineProperty(navigator, 'serviceWorker', {
      value: { register },
      configurable: true,
    });
    setSecure(true);
    setReady('complete');
    vi.stubEnv('PROD', true);
  });
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.restoreAllMocks();
    delete (document as unknown as Record<string, unknown>).readyState;
  });

  it('is a no-op when not in production', () => {
    vi.stubEnv('PROD', false);
    registerServiceWorker();
    expect(register).not.toHaveBeenCalled();
  });

  it('is a no-op when not a secure context', () => {
    setSecure(false);
    registerServiceWorker();
    expect(register).not.toHaveBeenCalled();
  });

  it('registers /sw.js immediately when document is complete', () => {
    registerServiceWorker();
    expect(register).toHaveBeenCalledWith('/sw.js');
  });

  it('waits for load when document is not complete', () => {
    setReady('loading');
    registerServiceWorker();
    expect(register).not.toHaveBeenCalled();
    window.dispatchEvent(new Event('load'));
    expect(register).toHaveBeenCalledWith('/sw.js');
  });

  it('logs failures with console.warn instead of throwing', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    register.mockRejectedValue(new Error('boom'));
    expect(() => registerServiceWorker()).not.toThrow();
    await Promise.resolve();
    await Promise.resolve();
    expect(warn).toHaveBeenCalled();
  });
});
