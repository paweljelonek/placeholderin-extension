import { describe, it, expect, vi, afterEach } from 'vitest';
import { normalizeEuNipCountries, primaryEuNipCountry } from '../../src/settings/euNipCountries';
import { loadSettings } from '../../src/settings';

function stubStorage(stored: Record<string, unknown>): void {
  vi.stubGlobal('chrome', {
    i18n: { getUILanguage: () => 'pl-PL' },
    storage: {
      sync: {
        get: (defaults: object, callback: (r: object) => void) => callback({ ...defaults, ...stored }),
      },
    },
  });
}

afterEach(() => vi.unstubAllGlobals());

describe('normalizeEuNipCountries()', () => {
  it('keeps at most 3 countries, in order', () => {
    expect(normalizeEuNipCountries(['ES', 'PL', 'DE', 'FR'])).toEqual(['ES', 'PL', 'DE']);
  });

  it('drops duplicates and unknown codes before applying the limit', () => {
    expect(normalizeEuNipCountries(['PL', 'PL', 'XX', null, 'DE', 'GR'])).toEqual(['PL', 'DE', 'GR']);
  });

  it('keeps an empty list', () => expect(normalizeEuNipCountries([])).toEqual([]));

  it('returns the defaults when the value is not a list', () => {
    expect(normalizeEuNipCountries(undefined)).toEqual(['PL', 'DE', 'FR']);
  });
});

describe('primaryEuNipCountry()', () => {
  it('returns the first favourite', () => expect(primaryEuNipCountry(['DE', 'PL'])).toBe('DE'));
  it('falls back to PL for an empty list', () => expect(primaryEuNipCountry([])).toBe('PL'));
});

describe('loadSettings()', () => {
  it('defaults to PL, DE and FR', async () => {
    stubStorage({});
    expect((await loadSettings()).euNipCountries).toEqual(['PL', 'DE', 'FR']);
  });

  it('respects a stored empty list', async () => {
    stubStorage({ euNipCountries: [] });
    expect((await loadSettings()).euNipCountries).toEqual([]);
  });

  it('sanitises stored countries', async () => {
    stubStorage({ euNipCountries: ['XX', 'NO'] });
    expect((await loadSettings()).euNipCountries).toEqual(['NO']);
  });
});
