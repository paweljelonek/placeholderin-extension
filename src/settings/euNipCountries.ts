import { EuNipCountry, isEuNipCountry } from '../filler/generators/euNip';

export const MAX_EU_NIP_COUNTRIES = 3;

export const DEFAULT_EU_NIP_COUNTRIES: readonly EuNipCountry[] = ['PL', 'DE', 'FR'];

/** Drops unknown codes and duplicates from stored data and enforces the limit. */
export function normalizeEuNipCountries(value: unknown): EuNipCountry[] {
  if (!Array.isArray(value)) return [...DEFAULT_EU_NIP_COUNTRIES];
  return [...new Set(value.filter(isEuNipCountry))].slice(0, MAX_EU_NIP_COUNTRIES);
}

/** Country used when the user is not asked to pick one. */
export function primaryEuNipCountry(countries: readonly EuNipCountry[]): EuNipCountry {
  return countries[0] ?? 'PL';
}
