import { EuNipCountry } from '../filler/generators/euNip';
import { CountryOption } from '../i18n/countries';
import { CountrySearchTexts, createCountrySearch } from './countrySearch';

export interface OverlayItem {
  type: string;
  label: string;
  icon: string;
}

export interface CountryPicker {
  title: string;
  favourites: readonly EuNipCountry[];
  countries: readonly CountryOption[];
  texts: CountrySearchTexts;
  onSelect: (country: EuNipCountry) => void;
}

const ATTR = 'data-placeholderin-overlay';

export function getOpenOverlay(): Element | null {
  return document.querySelector(`[${ATTR}]`);
}

export function showOverlay(
  anchor: HTMLElement,
  items: OverlayItem[],
  onSelect: (type: string) => void,
  countryPicker?: CountryPicker,
): () => void {
  const overlay = document.createElement('div');
  overlay.setAttribute(ATTR, '');

  Object.assign(overlay.style, {
    all: 'initial',
    position: 'absolute',
    zIndex: '2147483647',
    background: '#ffffff',
    border: '1.5px solid #e5e7eb',
    borderRadius: '10px',
    boxShadow: '0 4px 20px rgba(0,0,0,.12)',
    padding: '4px',
    minWidth: '170px',
    fontFamily: 'system-ui, -apple-system, sans-serif',
    fontSize: '13px',
    lineHeight: '1',
    color: '#1f2937',
  });

  // The shadow root keeps the search input invisible to page scripts, page styles
  // and our own field detection, which would otherwise treat it as a form field.
  const root = overlay.attachShadow({ mode: 'open' });
  const reposition = () => positionOverlay(overlay, anchor);

  items.forEach(item => root.appendChild(createButton(item, () => onSelect(item.type))));

  // Keep typing in the overlay from triggering keyboard shortcuts of the page.
  for (const type of ['keydown', 'keypress', 'keyup'] as const) {
    overlay.addEventListener(type, e => e.stopPropagation());
  }

  const previouslyFocused = document.activeElement;

  const close = (): void => {
    const hadFocus = root.activeElement !== null;
    overlay.remove();
    if (hadFocus && previouslyFocused instanceof HTMLElement) {
      previouslyFocused.focus({ preventScroll: true });
    }
  };

  overlay.addEventListener('keydown', e => {
    if (e.key !== 'Escape') return;
    e.preventDefault();
    close();
  });

  const search = countryPicker && appendCountryPicker(root, countryPicker, reposition);

  document.body.appendChild(overlay);
  reposition();
  search?.focus({ preventScroll: true });

  return close;
}

function appendCountryPicker(root: ShadowRoot, picker: CountryPicker, onResize: () => void): HTMLInputElement {
  const { title, favourites, countries, texts, onSelect } = picker;

  const group = document.createElement('div');
  group.setAttribute('role', 'group');
  group.setAttribute('aria-label', title);

  const heading = document.createElement('div');
  heading.textContent = title;
  Object.assign(heading.style, { padding: '8px 12px 4px', fontSize: '11px', color: '#6b7280' });
  group.appendChild(heading);

  favourites.forEach(code => {
    const country = countries.find(c => c.code === code);
    if (!country) return;
    const label = `${country.name} (${country.prefix})`;
    group.appendChild(createButton({ icon: country.flag, label }, () => onSelect(code)));
  });

  const search = createCountrySearch(countries, texts, onSelect, onResize);
  group.appendChild(search.element);
  root.appendChild(group);

  return search.input;
}

function createButton(item: Pick<OverlayItem, 'icon' | 'label'>, onClick: () => void): HTMLButtonElement {
  const btn = document.createElement('button');

  const iconSpan = document.createElement('span');
  iconSpan.textContent = item.icon;
  iconSpan.style.marginRight = '8px';

  const labelSpan = document.createElement('span');
  labelSpan.textContent = item.label;

  btn.appendChild(iconSpan);
  btn.appendChild(labelSpan);

  Object.assign(btn.style, {
    display: 'flex',
    alignItems: 'center',
    width: '100%',
    padding: '8px 12px',
    background: 'none',
    border: 'none',
    borderRadius: '7px',
    cursor: 'pointer',
    color: '#1f2937',
    fontSize: '13px',
    fontFamily: 'inherit',
    textAlign: 'left',
    boxSizing: 'border-box',
  });

  btn.addEventListener('mouseover', () => { btn.style.background = '#f3f4f6'; });
  btn.addEventListener('mouseout',  () => { btn.style.background = 'none'; });
  btn.addEventListener('mousedown', e => e.preventDefault());
  btn.addEventListener('click', () => onClick());

  return btn;
}

function positionOverlay(overlay: HTMLElement, anchor: HTMLElement): void {
  const rect = anchor.getBoundingClientRect();
  const scrollX = window.scrollX;
  const scrollY = window.scrollY;

  overlay.style.top  = `${rect.bottom + scrollY + 4}px`;
  overlay.style.left = `${rect.left   + scrollX}px`;

  const o = overlay.getBoundingClientRect();

  if (o.right > window.innerWidth - 8) {
    overlay.style.left = `${rect.right + scrollX - o.width}px`;
  }
  if (o.bottom > window.innerHeight - 8) {
    overlay.style.top = `${Math.max(rect.top - o.height - 4, 8) + scrollY}px`;
  }
}
