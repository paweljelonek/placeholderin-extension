import { Locale } from '../../settings';
import { NipCountry } from '../generators/nip';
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
  generate: (locale: Locale, nipCountry: NipCountry) => string;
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
