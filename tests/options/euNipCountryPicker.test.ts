import { describe, it, expect, beforeEach } from 'vitest';
import { renderEuNipCountryPicker } from '../../src/options/euNipCountryPicker';
import { EuNipCountry } from '../../src/filler/generators/euNip';

let container: HTMLDivElement;

beforeEach(() => { container = document.createElement('div'); });

function render(selected: EuNipCountry[]) {
  const getSelected = renderEuNipCountryPicker(container, selected, 'pl');
  const selects = Array.from(container.querySelectorAll('select'));
  const choose = (index: number, value: string) => {
    selects[index].value = value;
    selects[index].dispatchEvent(new Event('change'));
  };
  const isDisabled = (index: number, value: string) =>
    Array.from(selects[index].options).find(o => o.value === value)!.disabled;
  return { getSelected, selects, choose, isDisabled };
}

describe('renderEuNipCountryPicker()', () => {
  it('renders 3 labelled selects with the stored countries', () => {
    const { selects, getSelected } = render(['PL', 'GR']);
    expect(selects.map(s => s.value)).toEqual(['PL', 'GR', '']);
    expect(selects[0].getAttribute('aria-label')).toBe('Ulubione kraje NIP 1');
    expect(getSelected()).toEqual(['PL', 'GR']);
  });

  it('shows the country name and prefix next to the flag', () => {
    const { selects } = render([]);
    const greece = Array.from(selects[0].options).find(o => o.value === 'GR')!;
    expect(greece.textContent).toBe('🇬🇷 Grecja (EL)');
  });

  it('returns the changed choice without gaps', () => {
    const { choose, getSelected } = render(['PL', 'DE', 'FR']);
    choose(0, 'NO');
    choose(1, '');
    expect(getSelected()).toEqual(['NO', 'FR']);
  });

  it('allows choosing no country', () => {
    const { choose, getSelected } = render(['PL']);
    choose(0, '');
    expect(getSelected()).toEqual([]);
  });

  it('disables countries taken by another select', () => {
    const { choose, isDisabled } = render(['PL']);
    expect(isDisabled(1, 'PL')).toBe(true);
    choose(0, 'DE');
    expect(isDisabled(1, 'PL')).toBe(false);
    expect(isDisabled(1, 'DE')).toBe(true);
    expect(isDisabled(0, 'DE')).toBe(false);
  });
});
