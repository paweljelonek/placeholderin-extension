import { describe, it, expect, beforeAll, beforeEach, afterAll, vi } from 'vitest';
import { getOpenOverlay } from '../../src/content/overlay';
import { fillAll } from '../../src/filler';
import { Settings } from '../../src/settings';

const settings: Settings = {
  locale: 'pl',
  uiLanguage: 'pl',
  fillOnlyEmpty: false,
  shortcut: { key: 'f', altKey: true, ctrlKey: false, shiftKey: true },
  quickFillItems: ['city', 'nip'],
  nipCountries: ['PL', 'DE', 'GR'],
};
let stored: Settings;
let onStorageChanged: (changes: object, area: string) => void;
let field: HTMLInputElement;

beforeAll(async () => {
  stored = settings;
  vi.stubGlobal('chrome', {
    i18n: { getUILanguage: () => 'pl' },
    storage: {
      sync: { get: (_defaults: object, callback: (s: Settings) => void) => callback(stored) },
      onChanged: { addListener: (listener: typeof onStorageChanged) => { onStorageChanged = listener; } },
    },
    runtime: { onMessage: { addListener: () => {} } },
  });
  await import('../../src/content');
});

afterAll(() => vi.unstubAllGlobals());

beforeEach(() => {
  document.body.click(); // dismisses an overlay left open by the previous test
  document.body.innerHTML = '<input name="any">';
  field = document.querySelector('input')!;
  stored = { ...settings };
});

async function applyStoredSettings(): Promise<void> {
  onStorageChanged({}, 'sync');
  await new Promise(resolve => setTimeout(resolve));
}

function pressOnField(init: KeyboardEventInit): KeyboardEvent {
  const event = new KeyboardEvent('keydown', { bubbles: true, cancelable: true, ...init });
  field.dispatchEvent(new MouseEvent('mouseover', { bubbles: true }));
  field.dispatchEvent(event);
  return event;
}

async function openMenu(): Promise<ShadowRoot> {
  await applyStoredSettings();
  pressOnField({ key: 'f', altKey: true, shiftKey: true });
  return getOpenOverlay()!.shadowRoot!;
}

const combobox = (root: ShadowRoot) => root.querySelector<HTMLInputElement>('[role="combobox"]')!;
const buttons = (root: ShadowRoot) => Array.from(root.querySelectorAll('button'));
const optionTexts = (root: ShadowRoot) => Array.from(root.querySelectorAll('[role="option"]')).map(o => o.textContent);

function type(root: ShadowRoot, text: string): void {
  combobox(root).value = text;
  combobox(root).dispatchEvent(new Event('input', { bubbles: true }));
}

function press(root: ShadowRoot, key: string, init: KeyboardEventInit = {}): void {
  combobox(root).dispatchEvent(
    new KeyboardEvent('keydown', { key, bubbles: true, composed: true, cancelable: true, ...init }),
  );
}

function activeText(root: ShadowRoot): string | null | undefined {
  const id = combobox(root).getAttribute('aria-activedescendant');
  return id ? root.querySelector(`#${id}`)?.textContent : null;
}

describe('shortcut', () => {
  it('synchronously blocks the default action, so no character is typed', async () => {
    await applyStoredSettings();
    expect(pressOnField({ key: 'f', altKey: true, shiftKey: true }).defaultPrevented).toBe(true);
    expect(getOpenOverlay()).not.toBeNull();
  });

  it('leaves other keys alone', async () => {
    await applyStoredSettings();
    expect(pressOnField({ key: 'f' }).defaultPrevented).toBe(false);
    expect(getOpenOverlay()).toBeNull();
  });

  it('picks up a changed shortcut without reloading the page', async () => {
    stored = { ...settings, shortcut: { key: 'k', altKey: false, ctrlKey: true, shiftKey: false } };
    await applyStoredSettings();
    expect(pressOnField({ key: 'f', altKey: true, shiftKey: true }).defaultPrevented).toBe(false);
    expect(pressOnField({ key: 'k', ctrlKey: true }).defaultPrevented).toBe(true);
  });
});

describe('shortcut menu', () => {
  it('lists other data types first, then the favourite countries', async () => {
    const labels = buttons(await openMenu()).map(b => b.lastElementChild!.textContent);
    expect(labels).toEqual(['Miasto', 'Polska (PL)', 'Niemcy (DE)', 'Grecja (EL)']);
  });

  it('inserts a number of the clicked favourite and closes', async () => {
    const onInput = vi.fn();
    field.addEventListener('input', onInput);
    buttons(await openMenu())[2].click();
    expect(field.value).toMatch(/^DE\d{9}$/);
    expect(onInput).toHaveBeenCalledOnce();
    expect(getOpenOverlay()).toBeNull();
  });

  it('has a single NIP section', async () => {
    const root = await openMenu();
    const groups = Array.from(root.querySelectorAll('[role="group"]')).map(g => g.getAttribute('aria-label'));
    expect(groups).toEqual(['NIP']);
    expect(buttons(root).filter(b => b.lastElementChild!.textContent === 'NIP')).toEqual([]);
  });

  it.each([
    ['nip',        1, /^\d{10}$/],
    ['vat_number', 1, /^PL\d{10}$/],
    ['nip_ue',     1, /^PL\d{10}$/],
    ['nip',        2, /^DE\d{9}$/],
  ])('in field %s, favourite no. %i gives %s', async (name, index, format) => {
    field.name = name;
    buttons(await openMenu())[index].click();
    expect(field.value).toMatch(format);
  });

  it.each([
    [1, /^\d{10}$/],
    [2, /^\d{9}$/],
  ])('drops the prefix of favourite no. %i when only 10 characters fit', async (index, format) => {
    field.name = 'vat_number';
    field.maxLength = 10;
    buttons(await openMenu())[index].click();
    expect(field.value).toMatch(format);
  });

  it('applies the domestic format to Poland picked from the search too', async () => {
    field.name = 'nip';
    const root = await openMenu();
    type(root, 'polska');
    press(root, 'Enter');
    expect(field.value).toMatch(/^\d{10}$/);
  });

  it('still fills other data types', async () => {
    buttons(await openMenu())[0].click();
    expect(field.value).not.toBe('');
    expect(getOpenOverlay()).toBeNull();
  });

  it('offers only the search when there are no favourites', async () => {
    stored = { ...settings, nipCountries: [] };
    const root = await openMenu();
    expect(buttons(root)).toHaveLength(1);
    expect(combobox(root)).not.toBeNull();
  });

  it('has no country picker when the type is hidden in settings', async () => {
    stored = { ...settings, quickFillItems: ['city'] };
    const root = await openMenu();
    expect(buttons(root)).toHaveLength(1);
    expect(combobox(root)).toBeNull();
  });
});

describe('country search', () => {
  it('receives focus and starts collapsed', async () => {
    const root = await openMenu();
    expect(root.activeElement).toBe(combobox(root));
    expect(combobox(root).getAttribute('aria-expanded')).toBe('false');
  });

  it('filters while typing and highlights the first result', async () => {
    const root = await openMenu();
    type(root, 'wlo');
    expect(optionTexts(root)).toEqual(['🇮🇹 Włochy (IT)']);
    expect(combobox(root).getAttribute('aria-expanded')).toBe('true');
    expect(activeText(root)).toBe('🇮🇹 Włochy (IT)');
  });

  it('collapses again when the query is cleared', async () => {
    const root = await openMenu();
    type(root, 'wlo');
    type(root, '');
    expect(optionTexts(root)).toEqual([]);
    expect(combobox(root).getAttribute('aria-expanded')).toBe('false');
    expect(root.querySelector('[role="status"]')!.textContent).toBe('');
  });

  it('announces when nothing matches, and Enter does nothing', async () => {
    const root = await openMenu();
    type(root, 'narnia');
    expect(root.querySelector('[role="status"]')!.textContent).toBe('Brak pasujących krajów');
    press(root, 'Enter');
    expect(field.value).toBe('');
    expect(getOpenOverlay()).not.toBeNull();
  });

  it('inserts a number of the clicked result', async () => {
    const root = await openMenu();
    type(root, 'szwajcaria');
    root.querySelector<HTMLElement>('[role="option"]')!.click();
    expect(field.value).toMatch(/^CHE-/);
    expect(getOpenOverlay()).toBeNull();
  });

  it('can be used with the keyboard only', async () => {
    const root = await openMenu();
    press(root, 'ArrowDown');
    expect(optionTexts(root)).toHaveLength(30);
    const [first, second] = optionTexts(root);
    expect(activeText(root)).toBe(first);

    press(root, 'ArrowDown');
    expect(activeText(root)).toBe(second);
    press(root, 'ArrowUp');
    press(root, 'ArrowUp');
    expect(activeText(root)).toBe(optionTexts(root)[29]); // wraps around

    type(root, 'hiszpania');
    press(root, 'Enter');
    expect(field.value).toMatch(/^ES/);
    expect(getOpenOverlay()).toBeNull();
  });

  it('ignores Enter that confirms IME composition', async () => {
    const root = await openMenu();
    type(root, 'pol');
    press(root, 'Enter', { isComposing: true });
    expect(field.value).toBe('');
  });

  it('closes on Escape and returns focus to the field', async () => {
    field.focus();
    press(await openMenu(), 'Escape');
    expect(getOpenOverlay()).toBeNull();
    expect(document.activeElement).toBe(field);
  });

  it('does not leak key presses to page shortcuts', async () => {
    const pageShortcut = vi.fn();
    document.addEventListener('keydown', pageShortcut);
    const root = await openMenu();
    pageShortcut.mockClear();
    press(root, 's');
    document.removeEventListener('keydown', pageShortcut);
    expect(pageShortcut).not.toHaveBeenCalled();
  });

  it('is not treated as a page field', async () => {
    const root = await openMenu();
    combobox(root).name = 'vat_number';
    fillAll(settings);
    expect(combobox(root).value).toBe('');

    // Hovering the search must not make it the target of the next fill.
    combobox(root).dispatchEvent(new MouseEvent('mouseover', { bubbles: true, composed: true }));
    buttons(root)[1].click();
    expect(combobox(root).value).toBe('');
    expect(field.value).toMatch(/^PL\d{10}$/);
  });
});
