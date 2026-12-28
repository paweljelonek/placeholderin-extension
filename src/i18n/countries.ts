import { EuNipCountry, euNipCountries, euNipPrefix } from '../filler/generators/euNip';
import { Locale } from '../settings/types';

export interface CountryOption {
  code: EuNipCountry;
  /** Prefix used in VAT numbers, e.g. EL for Greece. */
  prefix: string;
  name: string;
  flag: string;
}

function flagEmoji(code: string): string {
  const REGIONAL_INDICATOR_OFFSET = 0x1f1e6 - 'A'.charCodeAt(0);
  return String.fromCodePoint(...Array.from(code, c => c.charCodeAt(0) + REGIONAL_INDICATOR_OFFSET));
}

/** All supported countries, named and sorted in the given language. */
export function countryOptions(lang: Locale): CountryOption[] {
  const names = new Intl.DisplayNames([lang], { type: 'region' });
  return euNipCountries
    .map(code => ({ code, prefix: euNipPrefix(code), name: names.of(code) ?? code, flag: flagEmoji(code) }))
    .sort((a, b) => a.name.localeCompare(b.name, lang));
}

function normalize(text: string): string {
  return text
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/ł/g, 'l') // the only letter in supported languages that NFD does not decompose
    .trim();
}

/** Filters by name or code; code matches come first, then names starting with the query. */
export function searchCountries(options: readonly CountryOption[], query: string): CountryOption[] {
  const q = normalize(query);
  if (!q) return [...options];

  const rank = ({ code, prefix, name }: CountryOption): number => {
    if ([code, prefix].some(c => c.toLowerCase() === q)) return 0;
    const normalized = normalize(name);
    if (normalized.startsWith(q)) return 1;
    return normalized.includes(q) ? 2 : -1;
  };

  return options
    .map(option => ({ option, rank: rank(option) }))
    .filter(match => match.rank >= 0)
    .sort((a, b) => a.rank - b.rank)
    .map(match => match.option);
}
