import { CountryOption, searchCountries } from '../i18n/countries';
import { EuNipCountry } from '../filler/generators/euNip';

export interface CountrySearchTexts {
  search: string;
  noResults: string;
}

const LIST_ID = 'country-list';
const optionId = (code: EuNipCountry) => `country-${code}`;

/**
 * Searchable country list following the ARIA combobox pattern: focus stays in the input
 * and the highlighted option is exposed through aria-activedescendant.
 * https://www.w3.org/WAI/ARIA/apg/patterns/combobox/
 */
export function createCountrySearch(
  countries: readonly CountryOption[],
  texts: CountrySearchTexts,
  onSelect: (country: EuNipCountry) => void,
  onResize: () => void,
): { element: HTMLElement; input: HTMLInputElement } {
  let results: CountryOption[] = [];
  let activeIndex = -1;

  const element = document.createElement('div');
  element.style.padding = '4px';

  const input = document.createElement('input');
  input.type = 'text';
  input.placeholder = texts.search;
  input.autocomplete = 'off';
  input.spellcheck = false;
  input.setAttribute('role', 'combobox');
  input.setAttribute('aria-label', texts.search);
  input.setAttribute('aria-autocomplete', 'list');
  input.setAttribute('aria-controls', LIST_ID);
  input.setAttribute('aria-expanded', 'false');
  Object.assign(input.style, {
    width: '100%',
    padding: '7px 8px',
    border: '1.5px solid #e5e7eb',
    borderRadius: '7px',
    outline: 'none',
    background: '#ffffff',
    color: '#1f2937',
    font: 'inherit',
    boxSizing: 'border-box',
  });
  input.addEventListener('focus', () => { input.style.borderColor = '#6366f1'; });
  input.addEventListener('blur',  () => { input.style.borderColor = '#e5e7eb'; });

  const list = document.createElement('div');
  list.id = LIST_ID;
  list.setAttribute('role', 'listbox');
  list.setAttribute('aria-label', texts.search);
  Object.assign(list.style, { maxHeight: '168px', overflowY: 'auto', marginTop: '4px' });
  list.hidden = true;

  const status = document.createElement('div');
  status.setAttribute('role', 'status');
  Object.assign(status.style, { color: '#6b7280' });

  element.append(input, list, status);

  function highlight(index: number): void {
    activeIndex = index;
    Array.from(list.children as HTMLCollectionOf<HTMLElement>).forEach((option, i) => {
      const active = i === index;
      option.setAttribute('aria-selected', String(active));
      option.style.background = active ? '#eef2ff' : 'none';
    });

    const active = results[index];
    if (active) input.setAttribute('aria-activedescendant', optionId(active.code));
    else input.removeAttribute('aria-activedescendant');
  }

  function createOption(country: CountryOption, index: number): HTMLElement {
    const option = document.createElement('div');
    option.id = optionId(country.code);
    option.setAttribute('role', 'option');
    option.textContent = `${country.flag} ${country.name} (${country.prefix})`;
    Object.assign(option.style, { padding: '7px 8px', borderRadius: '7px', cursor: 'pointer' });
    option.addEventListener('mousemove', () => { if (index !== activeIndex) highlight(index); });
    option.addEventListener('mousedown', e => e.preventDefault());
    option.addEventListener('click', () => onSelect(country.code));
    return option;
  }

  function show(matches: CountryOption[]): void {
    results = matches;
    list.replaceChildren(...matches.map(createOption));
    list.hidden = matches.length === 0;
    input.setAttribute('aria-expanded', String(matches.length > 0));
    highlight(matches.length > 0 ? 0 : -1);
    list.scrollTop = 0;
    onResize();
  }

  function setStatus(text: string): void {
    status.textContent = text;
    status.style.padding = text ? '7px 8px' : '0';
  }

  input.addEventListener('input', () => {
    const hasQuery = input.value.trim() !== '';
    const matches = hasQuery ? searchCountries(countries, input.value) : [];
    setStatus(hasQuery && matches.length === 0 ? texts.noResults : '');
    show(matches);
  });

  input.addEventListener('keydown', e => {
    if (e.isComposing) return;

    if (e.key === 'Enter') {
      e.preventDefault();
      if (results[activeIndex]) onSelect(results[activeIndex].code);
      return;
    }

    if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
    e.preventDefault();

    if (results.length === 0) {
      if (input.value.trim() === '') show([...countries]);
      return;
    }

    const step = e.key === 'ArrowDown' ? 1 : -1;
    highlight((activeIndex + step + results.length) % results.length);
    list.children[activeIndex].scrollIntoView({ block: 'nearest' });
  });

  return { element, input };
}
