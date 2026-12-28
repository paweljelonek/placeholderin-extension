import { Locale } from '../../settings';
import { NipCountry } from '../generators/nip';
import { firstName } from './firstName';
import { lastName } from './lastName';
import { city } from './city';
import { street } from './street';
import { postalCode } from './postalCode';
import { pesel } from './pesel';
import { nip } from './nip';
import { phone } from './phone';

export const attr = (f: HTMLInputElement) =>
  `${f.getAttribute('autocomplete') ?? ''} ${f.name} ${f.id} ${f.placeholder}`.toLowerCase();

export interface FillContext {
  field: HTMLInputElement;
  favouriteNipCountries: readonly NipCountry[];
  /** Country picked by the user, takes precedence over the favourites. */
  nipCountry?: NipCountry;
}

export interface Rule {
  type: string;
  icon: string;
  test: (field: HTMLInputElement) => boolean;
  generate: (locale: Locale, context: FillContext) => string;
}

export const rules: Rule[] = [
  firstName,
  lastName,
  city,
  street,
  postalCode,
  pesel,
  nip,
  phone,
];
