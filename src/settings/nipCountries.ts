import { NipCountry, isNipCountry } from '../filler/generators/nip';

export const MAX_NIP_COUNTRIES = 3;

export const DEFAULT_NIP_COUNTRIES: readonly NipCountry[] = ['PL', 'DE', 'FR'];

/** Drops unknown codes and duplicates from stored data and enforces the limit. */
export function normalizeNipCountries(value: unknown): NipCountry[] {
  if (!Array.isArray(value)) return [...DEFAULT_NIP_COUNTRIES];
  return [...new Set(value.filter(isNipCountry))].slice(0, MAX_NIP_COUNTRIES);
}

/** Country used when the user is not asked to pick one. */
export function primaryNipCountry(countries: readonly NipCountry[]): NipCountry {
  return countries[0] ?? 'PL';
}
