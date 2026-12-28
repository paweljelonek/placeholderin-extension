interface NipCountryDefinition {
  /** Prefix used in the number when it differs from the ISO 3166-1 code. */
  prefix?: string;
  /** Set when the prefix belongs to the number itself, so it cannot be written without it. */
  prefixRequired?: boolean;
  /** Returns a complete number, prefix included. */
  generate: () => string;
}

function randomInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function pick<T>(values: readonly T[]): T {
  return values[randomInt(0, values.length - 1)];
}

function randomDigits(length: number): string {
  return Array.from({ length }, () => randomInt(0, 9)).join('');
}

function nonZeroDigit(): number {
  return randomInt(1, 9);
}

function leadingNonZero(length: number): string {
  return `${nonZeroDigit()}${randomDigits(length - 1)}`;
}

function pad2(value: number): string {
  return String(value).padStart(2, '0');
}

/** Modulo that is never negative, unlike the % operator. */
function mod(value: number, divisor: number): number {
  return ((value % divisor) + divisor) % divisor;
}

function toDigits(value: string): number[] {
  return Array.from(value, Number);
}

function weightedSum(body: string, weights: readonly number[]): number {
  return toDigits(body).reduce((acc, d, i) => acc + d * weights[i], 0);
}

/** Luhn sum in which the rightmost digit is not doubled. */
function luhnSum(value: string): number {
  return toDigits(value).reverse().reduce((acc, d, i) => {
    if (i % 2 === 0) return acc + d;
    const doubled = d * 2;
    return acc + (doubled > 9 ? doubled - 9 : doubled);
  }, 0);
}

function luhnCheckDigit(body: string): number {
  return mod(-luhnSum(`${body}0`), 10);
}

function iso7064Mod11_10(body: string): number {
  const product = toDigits(body).reduce((acc, d) => ((acc + d) % 10 || 10) * 2 % 11, 10);
  return (11 - product) % 10;
}

/** Appends a check digit, drawing a new body when the result does not fit in a single digit. */
function withCheckDigit(createBody: () => string, calculate: (body: string) => number): string {
  let body: string;
  let checkDigit: number;

  do {
    body = createBody();
    checkDigit = calculate(body);
  } while (checkDigit > 9);

  return `${body}${checkDigit}`;
}

/**
 * Business VAT identification numbers, keyed by ISO 3166-1 alpha-2 code.
 * Only formats issued to companies are generated, never the ones based on personal numbers.
 */
const definitions = {
  // https://github.com/arthurdejong/python-stdnum/blob/master/stdnum/at/uid.py
  AT: {
    generate: () => `ATU${withCheckDigit(() => randomDigits(7), body => mod(6 - luhnSum(body), 10))}`,
  },
  // https://github.com/arthurdejong/python-stdnum/blob/master/stdnum/be/vat.py
  BE: {
    generate: () => {
      const body = `0${nonZeroDigit()}${randomDigits(6)}`;
      return `BE${body}${pad2(97 - (Number(body) % 97))}`;
    },
  },
  // https://github.com/arthurdejong/python-stdnum/blob/master/stdnum/bg/vat.py
  BG: {
    generate: () => `BG${withCheckDigit(() => leadingNonZero(8), body => {
      const check = weightedSum(body, [1, 2, 3, 4, 5, 6, 7, 8]) % 11;
      return check === 10 ? weightedSum(body, [3, 4, 5, 6, 7, 8, 9, 10]) % 11 % 10 : check;
    })}`,
  },
  // https://github.com/arthurdejong/python-stdnum/blob/master/stdnum/hr/oib.py
  HR: {
    generate: () => `HR${withCheckDigit(() => leadingNonZero(10), iso7064Mod11_10)}`,
  },
  // https://github.com/arthurdejong/python-stdnum/blob/master/stdnum/cy/vat.py
  CY: {
    generate: () => {
      const evenPositionValues = [1, 0, 5, 7, 9, 13, 15, 17, 19, 21];
      // Numbers starting with 12 are not issued, hence the fixed 10.
      const body = `10${randomDigits(6)}`;
      const sum = toDigits(body).reduce((acc, d, i) => acc + (i % 2 === 0 ? evenPositionValues[d] : d), 0);
      return `CY${body}${String.fromCharCode(65 + (sum % 26))}`;
    },
  },
  // https://github.com/arthurdejong/python-stdnum/blob/master/stdnum/cz/dic.py
  CZ: {
    generate: () => `CZ${withCheckDigit(
      // Legal entities: 8 digits, the first one is never 9.
      () => `${randomInt(1, 8)}${randomDigits(6)}`,
      body => (mod(-weightedSum(body, [8, 7, 6, 5, 4, 3, 2]), 11) || 1) % 10,
    )}`,
  },
  // https://github.com/arthurdejong/python-stdnum/blob/master/stdnum/dk/cvr.py
  DK: {
    generate: () => `DK${withCheckDigit(() => leadingNonZero(7), body => mod(-weightedSum(body, [2, 7, 6, 5, 4, 3, 2]), 11))}`,
  },
  // https://github.com/arthurdejong/python-stdnum/blob/master/stdnum/ee/kmkr.py
  EE: {
    generate: () => `EE${withCheckDigit(() => `10${randomDigits(6)}`, body => mod(-weightedSum(body, [3, 7, 1, 3, 7, 1, 3, 7]), 10))}`,
  },
  // https://github.com/arthurdejong/python-stdnum/blob/master/stdnum/fi/alv.py
  FI: {
    generate: () => `FI${withCheckDigit(() => leadingNonZero(7), body => mod(-weightedSum(body, [7, 9, 10, 5, 8, 4, 2]), 11))}`,
  },
  // https://github.com/arthurdejong/python-stdnum/blob/master/stdnum/fr/tva.py
  FR: {
    generate: () => {
      const siren = withCheckDigit(() => leadingNonZero(8), luhnCheckDigit);
      return `FR${pad2((12 + 3 * (Number(siren) % 97)) % 97)}${siren}`;
    },
  },
  // https://github.com/arthurdejong/python-stdnum/blob/master/stdnum/de/vat.py
  DE: {
    generate: () => `DE${withCheckDigit(() => leadingNonZero(8), iso7064Mod11_10)}`,
  },
  // https://github.com/arthurdejong/python-stdnum/blob/master/stdnum/gr/vat.py
  GR: {
    prefix: 'EL',
    generate: () => `EL${withCheckDigit(() => leadingNonZero(8), body => weightedSum(body, [256, 128, 64, 32, 16, 8, 4, 2]) % 11 % 10)}`,
  },
  // https://github.com/arthurdejong/python-stdnum/blob/master/stdnum/hu/anum.py
  HU: {
    generate: () => `HU${withCheckDigit(() => leadingNonZero(7), body => mod(-weightedSum(body, [9, 7, 3, 1, 9, 7, 3]), 10))}`,
  },
  // https://github.com/arthurdejong/python-stdnum/blob/master/stdnum/ie/vat.py
  IE: {
    generate: () => {
      const body = leadingNonZero(7);
      return `IE${body}${'WABCDEFGHIJKLMNOPQRSTUV'[weightedSum(body, [8, 7, 6, 5, 4, 3, 2]) % 23]}`;
    },
  },
  // https://github.com/arthurdejong/python-stdnum/blob/master/stdnum/it/iva.py
  IT: {
    generate: () => `IT${withCheckDigit(
      // 7-digit company number followed by a province code (001-100).
      () => `${leadingNonZero(7)}${String(randomInt(1, 100)).padStart(3, '0')}`,
      luhnCheckDigit,
    )}`,
  },
  // https://github.com/arthurdejong/python-stdnum/blob/master/stdnum/lv/pvn.py
  LV: {
    generate: () => `LV${withCheckDigit(() => `4${randomDigits(9)}`, body => mod(3 - weightedSum(body, [9, 1, 4, 8, 3, 10, 2, 5, 7, 6]), 11))}`,
  },
  // https://github.com/arthurdejong/python-stdnum/blob/master/stdnum/lt/pvm.py
  LT: {
    generate: () => `LT${withCheckDigit(() => `${leadingNonZero(7)}1`, body => {
      const check = weightedSum(body, [1, 2, 3, 4, 5, 6, 7, 8]) % 11;
      return check === 10 ? weightedSum(body, [3, 4, 5, 6, 7, 8, 9, 1]) % 11 % 10 : check;
    })}`,
  },
  // https://github.com/arthurdejong/python-stdnum/blob/master/stdnum/lu/tva.py
  LU: {
    generate: () => {
      const body = leadingNonZero(6);
      return `LU${body}${pad2(Number(body) % 89)}`;
    },
  },
  // https://github.com/arthurdejong/python-stdnum/blob/master/stdnum/mt/vat.py
  MT: {
    generate: () => {
      const body = leadingNonZero(6);
      return `MT${body}${pad2(37 - (weightedSum(body, [3, 4, 6, 7, 8, 9]) % 37))}`;
    },
  },
  // https://github.com/arthurdejong/python-stdnum/blob/master/stdnum/nl/btw.py
  NL: {
    generate: () => {
      // Satisfies both the pre-2020 (BSN) and the current (mod 97) checksum.
      const bsn = withCheckDigit(() => leadingNonZero(8), body => weightedSum(body, [9, 8, 7, 6, 5, 4, 3, 2]) % 11);
      // ISO 7064 mod 97-10 over "NL<bsn>B", with letters mapped to numbers (N=23, L=21, B=11).
      const remainder = toDigits(`2321${bsn}1100`).reduce((acc, d) => (acc * 10 + d) % 97, 0);
      return `NL${bsn}B${pad2(98 - remainder)}`;
    },
  },
  // https://github.com/arthurdejong/python-stdnum/blob/master/stdnum/pl/nip.py
  PL: {
    generate: () => `PL${withCheckDigit(() => leadingNonZero(9), body => weightedSum(body, [6, 5, 7, 2, 3, 4, 5, 6, 7]) % 11)}`,
  },
  // https://github.com/arthurdejong/python-stdnum/blob/master/stdnum/pt/nif.py
  PT: {
    generate: () => `PT${withCheckDigit(() => `5${randomDigits(7)}`, body => mod(-weightedSum(body, [9, 8, 7, 6, 5, 4, 3, 2]), 11) % 10)}`,
  },
  // https://github.com/arthurdejong/python-stdnum/blob/master/stdnum/ro/cui.py
  RO: {
    generate: () => `RO${withCheckDigit(() => leadingNonZero(7), body => 10 * weightedSum(body, [3, 2, 1, 7, 5, 3, 2]) % 11 % 10)}`,
  },
  // https://github.com/arthurdejong/python-stdnum/blob/master/stdnum/sk/dph.py
  SK: {
    generate: () => `SK${withCheckDigit(
      () => `${leadingNonZero(2)}${pick([2, 3, 4, 7, 8, 9])}${randomDigits(6)}`,
      body => mod(-Number(body) * 10, 11),
    )}`,
  },
  // https://github.com/arthurdejong/python-stdnum/blob/master/stdnum/si/ddv.py
  SI: {
    generate: () => `SI${withCheckDigit(() => leadingNonZero(7), body => {
      const check = 11 - (weightedSum(body, [8, 7, 6, 5, 4, 3, 2]) % 11);
      return check === 10 ? 0 : check;
    })}`,
  },
  // https://github.com/arthurdejong/python-stdnum/blob/master/stdnum/es/cif.py
  ES: {
    // A and B (joint-stock and limited companies) use a numeric check digit.
    generate: () => `ES${pick(['A', 'B'])}${withCheckDigit(() => randomDigits(7), luhnCheckDigit)}`,
  },
  // https://github.com/arthurdejong/python-stdnum/blob/master/stdnum/se/vat.py
  SE: {
    generate: () => `SE${withCheckDigit(() => `556${randomDigits(6)}`, luhnCheckDigit)}01`,
  },
  // https://github.com/arthurdejong/python-stdnum/blob/master/stdnum/gb/vat.py
  GB: {
    generate: () => {
      const body = `${randomInt(1, 8)}${randomDigits(6)}`;
      return `GB${body}${pad2(97 - (weightedSum(body, [8, 7, 6, 5, 4, 3, 2]) % 97))}`;
    },
  },
  // https://github.com/arthurdejong/python-stdnum/blob/master/stdnum/ch/vat.py
  CH: {
    prefix: 'CHE',
    prefixRequired: true,
    generate: () => {
      const uid = withCheckDigit(() => leadingNonZero(8), body => mod(-weightedSum(body, [5, 4, 3, 2, 7, 6, 5, 4]), 11));
      return `CHE-${uid.slice(0, 3)}.${uid.slice(3, 6)}.${uid.slice(6)} MWST`;
    },
  },
  // https://github.com/arthurdejong/python-stdnum/blob/master/stdnum/no/mva.py
  NO: {
    generate: () => `NO${withCheckDigit(() => `${randomInt(8, 9)}${randomDigits(7)}`, body => mod(-weightedSum(body, [3, 2, 7, 6, 5, 4, 3, 2]), 11))}MVA`,
  },
} as const satisfies Record<string, NipCountryDefinition>;

export type NipCountry = keyof typeof definitions;

export const nipCountries = Object.keys(definitions) as NipCountry[];

export function isNipCountry(value: unknown): value is NipCountry {
  return typeof value === 'string' && Object.prototype.hasOwnProperty.call(definitions, value);
}

export function nipPrefix(country: NipCountry): string {
  const definition: NipCountryDefinition = definitions[country];
  return definition.prefix ?? country;
}

/** Complete number of the given country, prefix included. */
export function generateNip(country: NipCountry): string {
  return definitions[country].generate();
}

/** The same number written with and without the country prefix. */
export interface NipVariants {
  country: NipCountry;
  prefixed: string;
  /** Null when the number has no form without the prefix. */
  bare: string | null;
}

export function generateNipVariants(country: NipCountry): NipVariants {
  const definition: NipCountryDefinition = definitions[country];
  const prefixed = definition.generate();
  const bare = definition.prefixRequired ? null : prefixed.slice(nipPrefix(country).length);
  return { country, prefixed, bare };
}
