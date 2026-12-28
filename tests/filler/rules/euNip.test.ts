import { describe, it, expect } from 'vitest';
import { rules } from '../../../src/filler/rules';

type Attr = 'name' | 'id' | 'placeholder' | 'autocomplete';

/** Returns the rule that "Fill form" would use for a field. */
function detect(value: string, attribute: Attr = 'name'): string | undefined {
  const el = document.createElement('input');
  el.setAttribute(attribute, value);
  return rules.find(r => r.test(el))?.type;
}

describe('euNip detection', () => {
  it.each([
    'vat', 'VAT', 'vat_number', 'vat-number', 'vatNumber', 'vat_id', 'vatId', 'vatin', 'vat_no', 'company_vat',
    'eu_vat', 'euVat', 'nip_ue', 'nip-ue', 'nipUe', 'nip_eu', 'eu_nip', 'euNip', 'ue_nip',
  ])('detects name %s', name => expect(detect(name)).toBe('euNip'));

  it.each(['VAT number', 'Numer VAT', 'NIP UE', 'NIP europejski'])('detects placeholder %s', text => {
    expect(detect(text, 'placeholder')).toBe('euNip');
  });

  it.each([
    'private', 'renovation', 'innovation', 'elevator', 'vatican', 'privat', 'motivation',
    'vat_rate', 'vat_amount', 'Stawka VAT', 'kwota_vat',
  ])('ignores %s', name => expect(detect(name)).toBeUndefined());
});

describe('nip detection next to euNip', () => {
  it.each(['nip', 'NIP', 'nip_firmy', 'company_nip', 'numer_nip', 'tax_id', 'tax-id', 'nip_europa_sa'])(
    'keeps %s as Polish NIP', name => expect(detect(name)).toBe('nip'),
  );

  it('prefers Polish NIP when the field is not marked as European', () => {
    expect(detect('NIP / VAT', 'placeholder')).toBe('nip');
  });

  it('does not match EU-marked fields even when used on its own', () => {
    const el = document.createElement('input');
    el.name = 'nip_ue';
    expect(rules.find(r => r.type === 'nip')!.test(el)).toBe(false);
  });
});
