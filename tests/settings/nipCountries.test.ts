import { describe, it, expect, vi, afterEach } from 'vitest';
import { normalizeNipCountries, primaryNipCountry } from '../../src/settings/nipCountries';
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

describe('normalizeNipCountries()', () => {
  it('keeps at most 3 countries, in order', () => {
    expect(normalizeNipCountries(['ES', 'PL', 'DE', 'FR'])).toEqual(['ES', 'PL', 'DE']);
  });

  it('drops duplicates and unknown codes before applying the limit', () => {
    expect(normalizeNipCountries(['PL', 'PL', 'XX', null, 'DE', 'GR'])).toEqual(['PL', 'DE', 'GR']);
  });

  it('keeps an empty list', () => expect(normalizeNipCountries([])).toEqual([]));

  it('returns the defaults when the value is not a list', () => {
    expect(normalizeNipCountries(undefined)).toEqual(['PL', 'DE', 'FR']);
  });
});

describe('primaryNipCountry()', () => {
  it('returns the first favourite', () => expect(primaryNipCountry(['DE', 'PL'])).toBe('DE'));
  it('falls back to PL for an empty list', () => expect(primaryNipCountry([])).toBe('PL'));
});

describe('loadSettings()', () => {
  it('defaults to PL, DE and FR', async () => {
    stubStorage({});
    expect((await loadSettings()).nipCountries).toEqual(['PL', 'DE', 'FR']);
  });

  it('shows NIP in the shortcut menu by default', async () => {
    stubStorage({});
    expect((await loadSettings()).quickFillItems).toContain('nip');
  });

  it('does not override stored menu items', async () => {
    stubStorage({ quickFillItems: ['city'] });
    expect((await loadSettings()).quickFillItems).toEqual(['city']);
  });

  it('respects a stored empty list', async () => {
    stubStorage({ nipCountries: [] });
    expect((await loadSettings()).nipCountries).toEqual([]);
  });

  it('sanitises stored countries', async () => {
    stubStorage({ nipCountries: ['XX', 'NO'] });
    expect((await loadSettings()).nipCountries).toEqual(['NO']);
  });
});
