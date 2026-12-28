import { NipVariants, nipCountries, nipPrefix } from './generators/nip';

export type NipFormat = 'prefixed' | 'bare';

/** Whether the browser would accept the value, judging by the attributes of the field. */
function accepts(field: HTMLInputElement, value: string): boolean {
  if (field.maxLength >= 0 && value.length > field.maxLength) return false;
  if (field.minLength > 0 && value.length < field.minLength) return false;
  if (field.type === 'number' && !/^\d+$/.test(value)) return false;
  return matchesPattern(field.pattern, value);
}

function matchesPattern(pattern: string | undefined, value: string): boolean {
  if (!pattern) return true; // also covers <textarea>, which has no pattern
  try {
    return new RegExp(`^(?:${pattern})$`, 'v').test(value);
  } catch {
    return true; // browsers ignore invalid patterns too
  }
}

/** Regular expression source matching values built like the given one, e.g. "B12" -> [A-Z]\d\d. */
function shapeOf(value: string): string {
  return value.replace(/[A-Z]|\d/g, c => (/\d/.test(c) ? '\\d' : '[A-Z]'));
}

const ANY_PREFIX = nipCountries.map(nipPrefix).join('|');

/** Reads the format from an example number in the placeholder, if there is exactly one kind of it. */
function formatFromPlaceholder(placeholder: string, { country, bare }: NipVariants & { bare: string }): NipFormat | null {
  // A space is allowed only after the prefix of the chosen country, so that "VAT NO 123456789" is not Norwegian.
  const prefixedExample = new RegExp(
    `(?<![A-Za-z\\d])(?:(?:${ANY_PREFIX})|${nipPrefix(country)}[\\s\\-])(?=[A-Z]*\\d)[A-Z\\d]{7,}`, 'g',
  );
  const bareExample = new RegExp(`(?<![A-Za-z\\d])${shapeOf(bare)}(?![A-Za-z\\d])`);

  const rest = placeholder.replace(prefixedExample, '');
  const hasPrefixed = rest !== placeholder;
  const hasBare = bareExample.test(rest);

  if (hasPrefixed === hasBare) return null;
  return hasPrefixed ? 'prefixed' : 'bare';
}

/**
 * Picks the variant of a number that suits the field: hard limits first (maxlength,
 * minlength, pattern), then an example in the placeholder, then a maxlength equal to
 * the length of one variant. Without a usable hint the default format is returned.
 */
export function chooseNipVariant(field: HTMLInputElement, variants: NipVariants, defaultFormat: NipFormat): string {
  const { country, prefixed, bare } = variants;
  if (bare === null) return prefixed;

  const fitsPrefixed = accepts(field, prefixed);
  const fitsBare = accepts(field, bare);
  if (fitsPrefixed !== fitsBare) return fitsPrefixed ? prefixed : bare;

  const fallback = defaultFormat === 'bare' ? bare : prefixed;
  if (!fitsPrefixed) return fallback;

  const hinted = formatFromPlaceholder(field.placeholder, { country, prefixed, bare });
  if (hinted) return hinted === 'bare' ? bare : prefixed;

  return [prefixed, bare].find(v => v.length === field.maxLength) ?? fallback;
}
