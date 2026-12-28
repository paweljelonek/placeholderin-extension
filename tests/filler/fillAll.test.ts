import { describe, it, expect, beforeEach } from 'vitest';
import { fillAll } from '../../src/filler';
import { Settings } from '../../src/settings';

const settings: Settings = {
  locale: 'pl',
  uiLanguage: 'pl',
  fillOnlyEmpty: true,
  shortcut: { key: 'f', altKey: true, ctrlKey: false, shiftKey: true },
  quickFillItems: [],
  nipCountries: ['DE', 'PL'],
};

const DOMESTIC = /^\d{10}$/;

const value = (id: string) => document.querySelector<HTMLInputElement>(`[data-id="${id}"]`)!.value;

beforeEach(() => {
  document.body.innerHTML = `
    <input data-id="nip" name="nip">
    <input data-id="tax_id" name="tax_id">
    <input data-id="mixed" placeholder="NIP / VAT">
    <input data-id="vat_number" name="vat_number">
    <input data-id="nip_ue" name="nip_ue">
    <input data-id="city" name="city">`;
});

describe('fillAll() with NIP fields', () => {
  it.each(['nip', 'tax_id', 'mixed'])('fills %s with a Polish NIP regardless of the favourites', id => {
    fillAll(settings);
    expect(value(id)).toMatch(DOMESTIC);
  });

  it.each(['vat_number', 'nip_ue'])('fills %s for the first favourite country', id => {
    fillAll(settings);
    expect(value(id)).toMatch(/^DE\d{9}$/);
  });

  it('uses a prefixed Polish number when there are no favourites', () => {
    fillAll({ ...settings, nipCountries: [] });
    expect(value('vat_number')).toMatch(/^PL\d{10}$/);
    expect(value('nip_ue')).toMatch(/^PL\d{10}$/);
    expect(value('nip')).toMatch(DOMESTIC);
  });

  it('adapts the format to the limits of each field', () => {
    document.querySelector<HTMLInputElement>('[name="vat_number"]')!.maxLength = 10;
    document.querySelector<HTMLInputElement>('[name="nip"]')!.pattern = 'PL[0-9]{10}';
    fillAll(settings);
    expect(value('vat_number')).toMatch(/^\d{9}$/);
    expect(value('nip')).toMatch(/^PL\d{10}$/);
  });

  it('fills all NIP and VAT fields, and nothing else, when only NIP is requested', () => {
    fillAll(settings, ['nip']);
    expect(value('nip')).toMatch(DOMESTIC);
    expect(value('vat_number')).toMatch(/^DE/);
    expect(value('city')).toBe('');
  });
});
