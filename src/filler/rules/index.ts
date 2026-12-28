import { Locale } from '../../settings';
import { EuNipCountry } from '../generators/euNip';
import { firstName } from './firstName';
import { lastName } from './lastName';
import { city } from './city';
import { street } from './street';
import { postalCode } from './postalCode';
import { pesel } from './pesel';
import { nip } from './nip';
import { euNip } from './euNip';
import { phone } from './phone';

export const attr = (f: HTMLInputElement) =>
  `${f.getAttribute('autocomplete') ?? ''} ${f.name} ${f.id} ${f.placeholder}`.toLowerCase();

export interface Rule {
  type: string;
  icon: string;
  test: (field: HTMLInputElement) => boolean;
  generate: (locale: Locale, euNipCountry: EuNipCountry) => string;
}

export const rules: Rule[] = [
  firstName,
  lastName,
  city,
  street,
  postalCode,
  pesel,
  nip,
  euNip,
  phone,
];
