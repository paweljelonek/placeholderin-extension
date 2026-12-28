import { describe, it, expect } from 'vitest';
import {
  NipCountry, generateNip, generateNipVariants, isNipCountry, nipCountries, nipPrefix,
} from '../../../src/filler/generators/nip';

// The validators check complete numbers instead of recomputing the check digit, so they
// do not share logic with the generators. The samples are the documented examples from
// https://github.com/arthurdejong/python-stdnum and prove the validators themselves.

const dot = (value: string, weights: number[]) =>
  weights.reduce((sum, w, i) => sum + w * Number(value[i]), 0);

function luhn(value: string): number {
  let sum = 0;
  for (let i = 0; i < value.length; i++) {
    const d = Number(value[value.length - 1 - i]);
    sum += i % 2 === 1 ? [0, 2, 4, 6, 8, 1, 3, 5, 7, 9][d] : d;
  }
  return sum % 10;
}

function mod11_10(value: string): boolean {
  let check = 5;
  for (const c of value) check = (((check || 10) * 2) % 11 + Number(c)) % 10;
  return check === 1;
}

interface Spec {
  format: RegExp;
  /** Receives the capture group of `format`. */
  valid: (n: string) => boolean;
  sample: string;
  /** The sample with a broken checksum. */
  broken: string;
}

const specs: Record<NipCountry, Spec> = {
  AT: { format: /^ATU(\d{8})$/, valid: n => (luhn(n.slice(0, 7)) + Number(n[7])) % 10 === 6, sample: 'ATU13585627', broken: 'ATU13585626' },
  BE: { format: /^BE([01]\d{9})$/, valid: n => (Number(n.slice(0, 8)) + Number(n.slice(8))) % 97 === 0, sample: 'BE0428759497', broken: 'BE0431150351' },
  BG: {
    format: /^BG(\d{9})$/,
    valid: n => {
      const first = dot(n, [1, 2, 3, 4, 5, 6, 7, 8]) % 11;
      const second = dot(n, [3, 4, 5, 6, 7, 8, 9, 10]) % 11;
      return Number(n[8]) === (first < 10 ? first : second % 10);
    },
    sample: 'BG175074752', broken: 'BG175074751',
  },
  HR: { format: /^HR(\d{11})$/, valid: mod11_10, sample: 'HR33392005961', broken: 'HR33392005962' },
  CY: {
    format: /^CY((?!12)\d{8}[A-Z])$/,
    valid: n => {
      const map: Record<string, number> = { 0: 1, 1: 0, 2: 5, 3: 7, 4: 9, 5: 13, 6: 15, 7: 17, 8: 19, 9: 21 };
      const sum = map[n[0]] + map[n[2]] + map[n[4]] + map[n[6]] + dot(n, [0, 1, 0, 1, 0, 1, 0, 1]);
      return 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.indexOf(n[8]) === sum % 26;
    },
    sample: 'CY10259033P', broken: 'CY10259033Z',
  },
  CZ: {
    format: /^CZ([0-8]\d{7})$/,
    valid: n => {
      const rest = dot(n, [8, 7, 6, 5, 4, 3, 2]) % 11;
      return Number(n[7]) === (rest === 0 ? 1 : rest === 1 ? 0 : 11 - rest);
    },
    sample: 'CZ25123891', broken: 'CZ25123890',
  },
  DK: { format: /^DK([1-9]\d{7})$/, valid: n => dot(n, [2, 7, 6, 5, 4, 3, 2, 1]) % 11 === 0, sample: 'DK13585628', broken: 'DK13585627' },
  EE: { format: /^EE(\d{9})$/, valid: n => dot(n, [3, 7, 1, 3, 7, 1, 3, 7, 1]) % 10 === 0, sample: 'EE100594102', broken: 'EE100594103' },
  FI: { format: /^FI(\d{8})$/, valid: n => dot(n, [7, 9, 10, 5, 8, 4, 2, 1]) % 11 === 0, sample: 'FI20774740', broken: 'FI20774741' },
  FR: {
    format: /^FR(\d{11})$/,
    valid: n => luhn(n.slice(2)) === 0 && Number(n.slice(0, 2)) === Number(`${n.slice(2)}12`) % 97,
    sample: 'FR40303265045', broken: 'FR84323140391',
  },
  DE: { format: /^DE([1-9]\d{8})$/, valid: mod11_10, sample: 'DE136695976', broken: 'DE136695978' },
  GR: {
    format: /^EL(\d{9})$/,
    valid: n => {
      let sum = 0;
      for (const c of n.slice(0, 8)) sum = sum * 2 + Number(c);
      return ((sum * 2) % 11) % 10 === Number(n[8]);
    },
    sample: 'EL094259216', broken: 'EL123456781',
  },
  HU: { format: /^HU(\d{8})$/, valid: n => dot(n, [9, 7, 3, 1, 9, 7, 3, 1]) % 10 === 0, sample: 'HU12892312', broken: 'HU12892313' },
  IE: {
    format: /^IE(\d{7}[A-W])$/,
    valid: n => (dot(n, [8, 7, 6, 5, 4, 3, 2]) - (n[7].charCodeAt(0) - 64)) % 23 === 0,
    sample: 'IE6433435F', broken: 'IE6433435E',
  },
  IT: { format: /^IT(\d{7}(?:0\d[1-9]|0[1-9]0|100)\d)$/, valid: n => luhn(n) === 0, sample: 'IT00743110157', broken: 'IT00743110158' },
  LV: { format: /^LV([4-9]\d{10})$/, valid: n => dot(n, [9, 1, 4, 8, 3, 10, 2, 5, 7, 6, 1]) % 11 === 3, sample: 'LV40003521600', broken: 'LV40003521601' },
  LT: {
    format: /^LT(\d{7}1\d)$/,
    valid: n => {
      const first = dot(n, [1, 2, 3, 4, 5, 6, 7, 8]) % 11;
      const second = dot(n, [3, 4, 5, 6, 7, 8, 9, 1]) % 11;
      return Number(n[8]) === (first < 10 ? first : second % 10);
    },
    sample: 'LT119511515', broken: 'LT119511514',
  },
  LU: { format: /^LU(\d{8})$/, valid: n => Number(n.slice(0, 6)) % 89 === Number(n.slice(6)), sample: 'LU15027442', broken: 'LU15027443' },
  MT: { format: /^MT([1-9]\d{7})$/, valid: n => dot(n, [3, 4, 6, 7, 8, 9, 10, 1]) % 37 === 0, sample: 'MT11679112', broken: 'MT11679113' },
  NL: {
    // Only the checksum valid since 2020 applies to this sample; see the BSN test below.
    format: /^NL(\d{9}B\d{2})$/,
    valid: n => BigInt(`2321${n.replace('B', '11')}`) % 97n === 1n,
    sample: 'NL002455799B11', broken: 'NL123456789B90',
  },
  PL: { format: /^PL(\d{10})$/, valid: n => dot(n, [6, 5, 7, 2, 3, 4, 5, 6, 7, -1]) % 11 === 0, sample: 'PL8567346215', broken: 'PL8567346216' },
  PT: {
    format: /^PT([1-9]\d{8})$/,
    valid: n => {
      const rest = dot(n, [9, 8, 7, 6, 5, 4, 3, 2]) % 11;
      return Number(n[8]) === (rest < 2 ? 0 : 11 - rest);
    },
    sample: 'PT501964843', broken: 'PT501964842',
  },
  RO: {
    format: /^RO([1-9]\d{1,9})$/,
    valid: n => (dot(n.padStart(10, '0'), [7, 5, 3, 2, 1, 7, 5, 3, 2]) * 10) % 11 % 10 === Number(n[n.length - 1]),
    sample: 'RO18547290', broken: 'RO18547291',
  },
  SK: { format: /^SK([1-9]\d[2-47-9]\d{7})$/, valid: n => Number(n) % 11 === 0, sample: 'SK2022749619', broken: 'SK2022749618' },
  SI: {
    format: /^SI([1-9]\d{7})$/,
    valid: n => {
      const rest = dot(n, [8, 7, 6, 5, 4, 3, 2]) % 11;
      return rest !== 0 && Number(n[7]) === (rest === 1 ? 0 : 11 - rest);
    },
    sample: 'SI50223054', broken: 'SI50223055',
  },
  ES: { format: /^ES[A-HJNP-SUVW](\d{8})$/, valid: n => luhn(n) === 0, sample: 'ESB64717838', broken: 'ESB64717839' },
  SE: { format: /^SE(\d{10})01$/, valid: n => luhn(n) === 0, sample: 'SE123456789701', broken: 'SE123456789101' },
  GB: { format: /^GB(\d{9})$/, valid: n => [0, 42, 55].includes(dot(n, [8, 7, 6, 5, 4, 3, 2, 10, 1]) % 97), sample: 'GB980780684', broken: 'GB802311781' },
  CH: {
    format: /^CHE-(\d{3}\.\d{3}\.\d{3}) (?:MWST|TVA|IVA)$/,
    valid: n => dot(n.replace(/\./g, ''), [5, 4, 3, 2, 7, 6, 5, 4, 1]) % 11 === 0,
    sample: 'CHE-107.787.577 IVA', broken: 'CHE-107.787.578 IVA',
  },
  NO: { format: /^NO(\d{9})MVA$/, valid: n => dot(n, [3, 2, 7, 6, 5, 4, 3, 2, 1]) % 11 === 0, sample: 'NO995525828MVA', broken: 'NO995525829MVA' },
};

function isValid(country: NipCountry, value: string): boolean {
  const match = specs[country].format.exec(value);
  return match !== null && specs[country].valid(match[1]);
}

describe('nipCountries', () => {
  it('covers EU-27 plus the United Kingdom, Switzerland and Norway', () => {
    expect([...nipCountries].sort()).toEqual([
      'AT', 'BE', 'BG', 'CH', 'CY', 'CZ', 'DE', 'DK', 'EE', 'ES', 'FI', 'FR', 'GB', 'GR', 'HR',
      'HU', 'IE', 'IT', 'LT', 'LU', 'LV', 'MT', 'NL', 'NO', 'PL', 'PT', 'RO', 'SE', 'SI', 'SK',
    ]);
  });
});

describe.each(nipCountries)('generateNip(%s)', country => {
  it('is checked by a validator that accepts a known number and rejects a broken one', () => {
    expect(isValid(country, specs[country].sample)).toBe(true);
    expect(isValid(country, specs[country].broken)).toBe(false);
  });

  it('generates numbers with a correct format and checksum', () => {
    const invalid = Array.from({ length: 2000 }, () => generateNip(country)).filter(n => !isValid(country, n));
    expect(invalid).toEqual([]);
  });

  it('starts with the country prefix', () => {
    expect(generateNip(country).startsWith(nipPrefix(country))).toBe(true);
  });
});

describe.each(nipCountries.filter(c => c !== 'CH'))('generateNipVariants(%s)', country => {
  it('returns the same valid number with and without the country code', () => {
    for (let i = 0; i < 200; i++) {
      const { prefixed, bare } = generateNipVariants(country);
      expect(isValid(country, prefixed)).toBe(true);
      expect(`${nipPrefix(country)}${bare}`).toBe(prefixed);
    }
  });
});

describe('generateNipVariants()', () => {
  it('gives 10 digits without a leading zero for Poland', () => {
    for (let i = 0; i < 2000; i++) expect(generateNipVariants('PL').bare).toMatch(/^[1-9]\d{9}$/);
  });

  it('strips only the country code, not letters that belong to the number', () => {
    expect(generateNipVariants('AT').bare).toMatch(/^U\d{8}$/);
    expect(generateNipVariants('GR').bare).toMatch(/^\d{9}$/);
    expect(generateNipVariants('ES').bare).toMatch(/^[AB]\d{8}$/);
  });

  it('has no variant without CHE for Switzerland', () => {
    const { prefixed, bare } = generateNipVariants('CH');
    expect(isValid('CH', prefixed)).toBe(true);
    expect(bare).toBeNull();
  });
});

describe('generateNip(NL)', () => {
  it('also satisfies the pre-2020 BSN checksum', () => {
    for (let i = 0; i < 500; i++) {
      expect(dot(generateNip('NL').slice(2), [9, 8, 7, 6, 5, 4, 3, 2, -1]) % 11).toBe(0);
    }
  });
});

describe('nipPrefix()', () => {
  it('uses EL for Greece', () => expect(nipPrefix('GR')).toBe('EL'));
  it('defaults to the ISO code', () => expect(nipPrefix('PL')).toBe('PL'));
});

describe('isNipCountry()', () => {
  it('accepts supported ISO codes', () => expect(isNipCountry('GR')).toBe(true));
  it.each(['EL', 'US', 'pl', '', 'toString', undefined, 1])('rejects %s', value => {
    expect(isNipCountry(value)).toBe(false);
  });
});
