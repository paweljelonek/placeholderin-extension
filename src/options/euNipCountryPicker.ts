import { EuNipCountry, isEuNipCountry } from '../filler/generators/euNip';
import { t } from '../i18n';
import { countryOptions } from '../i18n/countries';
import { Locale } from '../settings';
import { MAX_EU_NIP_COUNTRIES, normalizeEuNipCountries } from '../settings/euNipCountries';

function createOption(label: string, value: string): HTMLOptionElement {
  const option = document.createElement('option');
  option.value = value;
  option.textContent = label;
  return option;
}

/** Renders one select per favourite country and returns a getter for the current choice. */
export function renderEuNipCountryPicker(
  container: HTMLElement,
  selected: readonly EuNipCountry[],
  lang: Locale,
): () => EuNipCountry[] {
  const countries = countryOptions(lang);

  const selects = Array.from({ length: MAX_EU_NIP_COUNTRIES }, (_, i) => {
    const select = document.createElement('select');
    select.setAttribute('aria-label', `${t('settingsEuNipCountries', lang)} ${i + 1}`);
    select.append(
      createOption(t('settingsEuNipCountryNone', lang), ''),
      ...countries.map(c => createOption(`${c.flag} ${c.name} (${c.prefix})`, c.code)),
    );
    select.value = selected[i] ?? '';
    return select;
  });

  const disableTaken = (): void => {
    selects.forEach(select => {
      const taken = new Set(selects.filter(s => s !== select).map(s => s.value));
      Array.from(select.options).forEach(o => { o.disabled = o.value !== '' && taken.has(o.value); });
    });
  };

  selects.forEach(select => select.addEventListener('change', disableTaken));
  disableTaken();
  container.replaceChildren(...selects);

  return () => normalizeEuNipCountries(selects.map(s => s.value).filter(isEuNipCountry));
}
