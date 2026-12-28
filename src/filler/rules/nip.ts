import { Rule, attr } from './index';
import { generateNipVariants } from '../generators/nip';
import { chooseNipVariant } from '../nipFormat';
import { primaryNipCountry } from '../../settings/nipCountries';

const NIP = /(?<![a-z])nip(?![a-z])|tax[_-]?id/;

/** A NIP field explicitly marked as European, e.g. nip_ue, eu-nip, "NIP europejski". */
const EU_MARKED_NIP = /(?<![a-z])(?:nip[\s_-]*(?:ue|eu|europejski)|(?:ue|eu)[\s_-]*nip)(?![a-z])/;

/** VAT number fields, but not VAT rates or amounts. */
const VAT_NUMBER =
  /(?<![a-z])(?<!(?:stawka|kwota)[\s_-]*)(?:eu)?vat(?:in|id|no|nr|num|number)?(?![a-z])(?![\s_-]*(?:rate|amount|percent|value|total))/;

/** A field that, judging by its name, expects a Polish number without the country prefix. */
function isDomesticNip(field: HTMLInputElement): boolean {
  const text = attr(field);
  return NIP.test(text) && !EU_MARKED_NIP.test(text);
}

export const nip: Rule = {
  type: 'nip',
  icon: '🏢',
  test: f => [NIP, EU_MARKED_NIP, VAT_NUMBER].some(pattern => pattern.test(attr(f))),
  generate: (_locale, { field, favouriteNipCountries, nipCountry }) => {
    const domestic = isDomesticNip(field);
    const country = nipCountry ?? (domestic ? 'PL' : primaryNipCountry(favouriteNipCountries));
    return chooseNipVariant(field, generateNipVariants(country), domestic && country === 'PL' ? 'bare' : 'prefixed');
  },
};
