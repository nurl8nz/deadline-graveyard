import { describe, expect, it } from 'vitest';
import { defaultSettings, deserializeSettings, serializeSettings } from './settings';

describe('settings', () => {
  it('round-trips', () => {
    const s = { ...defaultSettings, alertsEnabled: true, onboardingCompleted: true };
    expect(deserializeSettings(serializeSettings(s))).toEqual(s);
  });
  it('returns defaults on corruption', () => {
    for (const raw of [null, '', '{oops', '[]', 'null', '5']) {
      expect(deserializeSettings(raw)).toEqual(defaultSettings);
    }
  });
  it('validates booleans individually', () => {
    expect(
      deserializeSettings('{"alertsEnabled":"yes","soundEnabled":true,"onboardingCompleted":1}'),
    ).toEqual({ ...defaultSettings, soundEnabled: true });
  });
});
