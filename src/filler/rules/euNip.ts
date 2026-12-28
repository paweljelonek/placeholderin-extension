import { Rule, attr } from './index';
import { generateEuNip } from '../generators/euNip';

/** A NIP field explicitly marked as European, e.g. nip_ue, eu-nip, "NIP europejski". */
const EU_MARKED_NIP = /(?<![a-z])(?:nip[\s_-]*(?:ue|eu|europejski)|(?:ue|eu)[\s_-]*nip)(?![a-z])/;

/** VAT number fields, but not VAT rates or amounts. */
const VAT_NUMBER =
  /(?<![a-z])(?<!(?:stawka|kwota)[\s_-]*)(?:eu)?vat(?:in|id|no|nr|num|number)?(?![a-z])(?![\s_-]*(?:rate|amount|percent|value|total))/;

export function isEuMarkedNip(field: HTMLInputElement): boolean {
  return EU_MARKED_NIP.test(attr(field));
}

export const euNip: Rule = {
  type: 'euNip',
  icon: '🇪🇺',
  test: f => isEuMarkedNip(f) || VAT_NUMBER.test(attr(f)),
  generate: (_locale, euNipCountry) => generateEuNip(euNipCountry),
};
