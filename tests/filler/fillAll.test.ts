import { describe, it, expect, beforeEach } from 'vitest';
import { fillAll } from '../../src/filler';
import { Settings } from '../../src/settings';

const settings: Settings = {
  locale: 'pl',
  uiLanguage: 'pl',
  fillOnlyEmpty: true,
  shortcut: { key: 'f', altKey: true, ctrlKey: false, shiftKey: true },
  quickFillItems: [],
  euNipCountries: ['DE', 'PL'],
};

const value = (name: string) => document.querySelector<HTMLInputElement>(`[name="${name}"]`)!.value;

beforeEach(() => {
  document.body.innerHTML = '<input name="nip"><input name="vat_number">';
});

describe('fillAll()', () => {
  it('fills VAT numbers for the first favourite country and leaves NIP Polish', () => {
    fillAll(settings);
    expect(value('vat_number')).toMatch(/^DE\d{9}$/);
    expect(value('nip')).toMatch(/^\d{10}$/);
  });

  it('uses PL when there are no favourites', () => {
    fillAll({ ...settings, euNipCountries: [] });
    expect(value('vat_number')).toMatch(/^PL\d{10}$/);
  });

  it('fills only VAT numbers when requested', () => {
    fillAll(settings, ['euNip']);
    expect(value('vat_number')).not.toBe('');
    expect(value('nip')).toBe('');
  });
});
