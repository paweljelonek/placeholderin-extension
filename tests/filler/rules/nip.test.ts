import { describe, it, expect } from 'vitest';
import { rules } from '../../../src/filler/rules';

type Attr = 'name' | 'id' | 'placeholder';

/** Returns the rule that "Fill form" would use for a field. */
function detect(value: string, attribute: Attr = 'name'): string | undefined {
  const el = document.createElement('input');
  el.setAttribute(attribute, value);
  return rules.find(r => r.test(el))?.type;
}

describe('nip rule', () => {
  it.each([
    // Polish NIP
    'nip', 'NIP', 'nip_firmy', 'nip-firmy', 'firma_nip', 'numer_nip', 'company_nip', 'nip_europa_sa', 'tax_id', 'tax-id',
    // European VAT number
    'vat', 'VAT', 'vat_number', 'vat-number', 'vatNumber', 'vat_id', 'vatId', 'vatin', 'vat_no', 'company_vat',
    'eu_vat', 'euVat', 'nip_ue', 'nip-ue', 'nipUe', 'nip_eu', 'eu_nip', 'euNip', 'ue_nip',
  ])('detects name %s', name => expect(detect(name)).toBe('nip'));

  it('detects id NIP', () => expect(detect('NIP', 'id')).toBe('nip'));

  it.each(['NIP firmy', 'NIP / VAT', 'VAT number', 'Numer VAT', 'NIP UE', 'NIP europejski'])(
    'detects placeholder %s', text => expect(detect(text, 'placeholder')).toBe('nip'),
  );

  it.each([
    'email', 'nipple', 'private', 'renovation', 'innovation', 'elevator', 'vatican', 'privat', 'motivation',
    'vat_rate', 'vat_amount', 'Stawka VAT', 'kwota_vat',
  ])('ignores %s', name => expect(detect(name)).toBeUndefined());

  it('is the only rule for tax numbers', () => {
    expect(rules.filter(r => /nip|vat/i.test(r.type)).map(r => r.type)).toEqual(['nip']);
  });
});
