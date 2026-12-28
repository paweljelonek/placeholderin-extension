import { describe, it, expect } from 'vitest';
import { NipVariants } from '../../src/filler/generators/nip';
import { chooseNipVariant } from '../../src/filler/nipFormat';
import { nip } from '../../src/filler/rules/nip';

const PL: NipVariants = { country: 'PL', prefixed: 'PL8567346215', bare: '8567346215' };
const AT: NipVariants = { country: 'AT', prefixed: 'ATU13585627', bare: 'U13585627' };
const CH: NipVariants = { country: 'CH', prefixed: 'CHE-107.787.577 MWST', bare: null };

function field(attributes: Record<string, string | number>, tag = 'input'): HTMLInputElement {
  const el = document.createElement(tag);
  Object.entries(attributes).forEach(([name, value]) => el.setAttribute(name, String(value)));
  return el as HTMLInputElement;
}

/** Formats chosen for the same field when the default is bare and when it is prefixed. */
function choose(attributes: Record<string, string | number>, variants = PL, tag?: string): string[] {
  const el = field(attributes, tag);
  return (['bare', 'prefixed'] as const).map(format =>
    chooseNipVariant(el, variants, format) === variants.bare ? 'bare' : 'prefixed',
  );
}

const DEFAULT  = ['bare', 'prefixed'];
const BARE     = ['bare', 'bare'];
const PREFIXED = ['prefixed', 'prefixed'];

describe('chooseNipVariant()', () => {
  it.each([
    ['no hints',                              {},                                                   DEFAULT],
    // maxlength and minlength
    ['maxlength 10',                          { maxlength: 10 },                                    BARE],
    ['maxlength 11',                          { maxlength: 11 },                                    BARE],
    ['maxlength 12',                          { maxlength: 12 },                                    PREFIXED],
    ['maxlength 13',                          { maxlength: 13 },                                    DEFAULT],
    ['maxlength 255',                         { maxlength: 255 },                                   DEFAULT],
    ['maxlength too small for both',          { maxlength: 5 },                                     DEFAULT],
    ['minlength 12',                          { minlength: 12 },                                    PREFIXED],
    ['minlength 10',                          { minlength: 10 },                                    DEFAULT],
    // pattern
    ['pattern with digits only',              { pattern: '[0-9]{10}' },                             BARE],
    ['pattern requiring a prefix',            { pattern: '[A-Z]{2}[0-9]+' },                        PREFIXED],
    ['pattern allowing both',                 { pattern: '(PL)?[0-9]{10}' },                        DEFAULT],
    ['pattern matching only a part',          { pattern: '[0-9]' },                                 DEFAULT],
    ['pattern with alternatives',             { pattern: '[0-9]{10}|x' },                           BARE],
    ['pattern requiring dashes',              { pattern: '\\d{3}-\\d{3}-\\d{2}-\\d{2}' },           DEFAULT],
    ['invalid pattern',                       { pattern: '[0-9' },                                  DEFAULT],
    ['type number',                           { type: 'number' },                                   BARE],
    // placeholder
    ['example with a prefix',                 { placeholder: 'np. PL1234567890' },                  PREFIXED],
    ['example with a separated prefix',       { placeholder: 'PL 1234567890' },                     PREFIXED],
    ['example of another country',            { placeholder: 'DE123456789' },                       PREFIXED],
    ['example with digits only',              { placeholder: '1234567890' },                        BARE],
    ['examples of both kinds',                { placeholder: '1234567890 lub PL1234567890' },       DEFAULT],
    ['plain text placeholder',                { placeholder: 'Numer VAT' },                         DEFAULT],
    ['digits of a different length',          { placeholder: 'VAT NO 123456789' },                  DEFAULT],
    // priority
    ['maxlength over placeholder',            { maxlength: 10, placeholder: 'PL1234567890' },       BARE],
    ['pattern over placeholder',              { pattern: 'PL\\d{10}', placeholder: '1234567890' },  PREFIXED],
    ['placeholder over an exact maxlength',   { maxlength: 12, placeholder: '1234567890' },         BARE],
  ])('%s', (_name, attributes, expected) => {
    expect(choose(attributes)).toEqual(expected);
  });

  it('respects maxlength of a textarea', () => {
    expect(choose({ maxlength: 10 }, PL, 'textarea')).toEqual(BARE);
    expect(choose({}, PL, 'textarea')).toEqual(DEFAULT);
  });

  it('recognises letters that belong to the number', () => {
    expect(choose({ placeholder: 'U12345678' }, AT)).toEqual(BARE);
    expect(choose({ placeholder: 'ATU12345678' }, AT)).toEqual(PREFIXED);
    expect(choose({ maxlength: 9 }, AT)).toEqual(BARE);
  });

  it('never truncates or strips a number that has a single form', () => {
    expect(chooseNipVariant(field({ maxlength: 10 }), CH, 'bare')).toBe(CH.prefixed);
  });
});

describe('nip rule on Polish fields', () => {
  const fill = (name: string, maxlength?: number) =>
    nip.generate('pl', {
      field: field({ name, ...(maxlength === undefined ? {} : { maxlength }) }),
      favouriteNipCountries: ['PL'],
    });

  it.each([
    ['nip',        undefined, /^\d{10}$/],
    ['nip',        10,        /^\d{10}$/],
    ['nip',        11,        /^\d{10}$/],
    ['nip',        12,        /^PL\d{10}$/],
    ['nip',        13,        /^\d{10}$/],
    ['nip',        255,       /^\d{10}$/],
    ['vat_number', undefined, /^PL\d{10}$/],
    ['vat_number', 10,        /^\d{10}$/],
    ['vat_number', 11,        /^\d{10}$/],
    ['vat_number', 12,        /^PL\d{10}$/],
    ['vat_number', 13,        /^PL\d{10}$/],
    ['vat_number', 255,       /^PL\d{10}$/],
    ['vat_number', 5,         /^PL\d{10}$/],
  ])('%s with maxlength %s', (name, maxlength, format) => {
    expect(fill(name, maxlength)).toMatch(format);
  });
});
