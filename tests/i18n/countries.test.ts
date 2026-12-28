import { describe, it, expect } from 'vitest';
import { countryOptions, searchCountries } from '../../src/i18n/countries';
import { Locale } from '../../src/settings/types';

const pl = countryOptions('pl');
const search = (query: string, options = pl) => searchCountries(options, query).map(c => c.code);

describe('countryOptions()', () => {
  it.each(Object.values(Locale))('names and sorts all countries in "%s"', lang => {
    const options = countryOptions(lang);
    expect(options).toHaveLength(30);
    expect(options.every(o => o.name !== o.code)).toBe(true);
    const names = options.map(o => o.name);
    expect(names).toEqual([...names].sort((a, b) => a.localeCompare(b, lang)));
  });

  it('exposes the name, prefix and flag', () => {
    expect(pl.find(o => o.code === 'GR')).toEqual({ code: 'GR', prefix: 'EL', name: 'Grecja', flag: '🇬🇷' });
  });
});

describe('searchCountries()', () => {
  it('returns everything for a blank query', () => expect(search('  ')).toHaveLength(30));
  it('ignores case',                         () => expect(search('NIEM')).toEqual(['DE']));
  it('ignores diacritics in the name',       () => expect(search('wlochy')).toEqual(['IT']));
  it('ignores diacritics in the query',      () => expect(search('Pólska')).toEqual(['PL']));
  it('matches the middle of a name',         () => expect(search('brytania')).toEqual(['GB']));
  it('finds Greece by ISO code and prefix',  () => {
    expect(search('gr')[0]).toBe('GR');
    expect(search('el')[0]).toBe('GR');
  });
  it('puts a code match before name matches', () => {
    expect(search('de', countryOptions('en'))).toEqual(['DE', 'DK', 'SE']);
  });
  it('uses the interface language',          () => expect(search('osterreich', countryOptions('de'))).toEqual(['AT']));
  it('returns nothing for an unknown country', () => expect(search('narnia')).toEqual([]));
});
